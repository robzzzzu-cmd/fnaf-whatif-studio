#!/usr/bin/env node
/**
 * Step 3: Universal V3 Hybrid TOI WebGL Video, Shorts & Thumbnail Renderer
 * Uses Headless Chrome (Puppeteer) + Three.js + direct FFmpeg piping (zero frame PNG disk bloat!).
 *
 * Modes:
 *   --mode landscape [--shard k/N] [--workers 2] [--max-frames N]
 *   --mode concat
 *   --mode shorts [--short-idx 1] [--workers 2] [--max-frames N]
 *   --mode thumbnails
 */

const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const ENGINE_DIR = path.join(ROOT, 'engine');
const OUT_DIR = path.join(ROOT, 'output');
const THREE_BUILD_DIR = path.join(ROOT, 'node_modules', 'three', 'build');

function parseArgs(argv) {
  const args = { mode: 'landscape', shard: null, workers: 2, maxFrames: null, shortIdx: null };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--mode') args.mode = argv[++i];
    else if (k === '--shard') args.shard = argv[++i];
    else if (k === '--workers') args.workers = Math.max(1, parseInt(argv[++i], 10) || 2);
    else if (k === '--max-frames') args.maxFrames = parseInt(argv[++i], 10) || null;
    else if (k === '--short-idx') args.shortIdx = parseInt(argv[++i], 10) || null;
  }
  return args;
}

function detectChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Chrome/Chromium binary. Set CHROME_PATH environment variable.');
}

function startStaticServer() {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let filePath;
      if (urlPath.startsWith('/three/')) {
        filePath = path.join(THREE_BUILD_DIR, urlPath.slice('/three/'.length));
      } else {
        const rel = urlPath === '/' ? 'engine.html' : urlPath.replace(/^\/+/, '');
        filePath = path.join(ENGINE_DIR, rel);
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/engine.html` });
    });
  });
}

async function launchBrowser() {
  const executablePath = detectChrome();
  return puppeteer.launch({
    executablePath,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--window-size=1280,1920',
    ],
  });
}

async function setupPage(browser, url, timeline, mode, width, height, shortMeta = null) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on('pageerror', (err) => console.error('[PageError]', err.message));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__ENGINE_READY === true, { timeout: 30000 });
  await page.evaluate(
    (tl, m, w, h, sm) => {
      window.initEngine(tl, m, w, h, sm);
      const comp = document.createElement('canvas');
      comp.width = w;
      comp.height = h;
      const ctx = comp.getContext('2d');
      const gl = document.getElementById('gl');
      const ov = document.getElementById('overlay');
      window.__captureFrame = (t, asPng = false) => {
        window.renderFrame(t);
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(gl, 0, 0, w, h);
        ctx.drawImage(ov, 0, 0, w, h);
        return comp.toDataURL(asPng ? 'image/png' : 'image/jpeg', 0.94).split(',')[1];
      };
      window.__captureThumb = (variant) => {
        window.renderThumbnail(variant);
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(gl, 0, 0, w, h);
        ctx.drawImage(ov, 0, 0, w, h);
        return comp.toDataURL('image/png').split(',')[1];
      };
    },
    timeline,
    mode,
    width,
    height,
    shortMeta
  );
  return page;
}

function renderFrameSliceToMp4({ page, startFrame, endFrame, fps, tOffset, outMp4, label }) {
  return new Promise(async (resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-f', 'image2pipe',
        '-vcodec', 'mjpeg',
        '-framerate', String(fps),
        '-i', '-',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '19',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        outMp4,
      ],
      { stdio: ['pipe', 'ignore', 'pipe'] }
    );

    let errLog = '';
    ff.stderr.on('data', (d) => { errLog += d.toString(); });
    ff.on('error', reject);

    const total = endFrame - startFrame;
    const t0 = Date.now();
    try {
      for (let f = startFrame; f < endFrame; f++) {
        const t = tOffset + f / fps;
        const b64 = await page.evaluate((timeVal) => window.__captureFrame(timeVal, false), t);
        const buf = Buffer.from(b64, 'base64');
        if (!ff.stdin.write(buf)) {
          await new Promise((r) => ff.stdin.once('drain', r));
        }
        const done = f - startFrame + 1;
        if (done % 120 === 0 || done === total) {
          const dt = ((Date.now() - t0) / 1000).toFixed(1);
          const rate = (done / Math.max(0.1, (Date.now() - t0) / 1000)).toFixed(1);
          console.log(`[Render:${label}] ${done}/${total} frames (${dt}s, ${rate} fps)`);
        }
      }
      ff.stdin.end();
    } catch (err) {
      ff.kill('SIGKILL');
      return reject(err);
    }

    ff.on('close', (code) => {
      if (code === 0) resolve(outMp4);
      else reject(new Error(`FFmpeg exited ${code} for ${label}: ${errLog.slice(-400)}`));
    });
  });
}

function concatVideos(partFiles, outMp4, audioPath = null) {
  const listPath = outMp4 + '.concat.txt';
  const lines = partFiles.map((f) => `file '${path.resolve(f).replace(/'/g, "'\\''")}'`);
  fs.writeFileSync(listPath, lines.join('\n') + '\n', 'utf-8');
  const args = ['-y', '-f', 'concat', '-safe', '0', '-i', listPath];
  if (audioPath && fs.existsSync(audioPath)) {
    args.push('-i', audioPath, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', outMp4);
  } else {
    args.push('-c:v', 'copy', '-movflags', '+faststart', outMp4);
  }
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  fs.unlinkSync(listPath);
}

async function renderRangeParallel({ browser, url, timeline, mode, width, height, fps, totalFrames, tOffset, outMp4, workers, label, shortMeta = null, audioPath = null }) {
  const wCount = Math.min(workers, Math.max(1, totalFrames));
  const tmpDir = path.join(OUT_DIR, '_render_tmp');
  fs.mkdirSync(tmpDir, { recursive: true });

  const perWorker = Math.ceil(totalFrames / wCount);
  const jobs = [];
  const partFiles = [];

  for (let w = 0; w < wCount; w++) {
    const f0 = w * perWorker;
    const f1 = Math.min(totalFrames, f0 + perWorker);
    if (f0 >= f1) continue;
    const partMp4 = path.join(tmpDir, `${label}_w${w}.mp4`);
    partFiles.push(partMp4);
    jobs.push(
      (async () => {
        const page = await setupPage(browser, url, timeline, mode, width, height, shortMeta);
        try {
          await renderFrameSliceToMp4({ page, startFrame: f0, endFrame: f1, fps, tOffset, outMp4: partMp4, label: `${label}-w${w}` });
        } finally {
          await page.close();
        }
      })()
    );
  }

  await Promise.all(jobs);
  concatVideos(partFiles, outMp4, audioPath);
  for (const pf of partFiles) {
    if (fs.existsSync(pf)) fs.unlinkSync(pf);
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'studio.config.json'), 'utf-8'));
  const tlPath = path.join(OUT_DIR, 'timeline.json');
  if (!fs.existsSync(tlPath)) {
    throw new Error(`Missing ${tlPath}. Run 01_generate_episode.py and 02_synthesize_audio.py first.`);
  }
  const timeline = JSON.parse(fs.readFileSync(tlPath, 'utf-8'));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  if (args.mode === 'concat') {
    const shardsDir = path.join(OUT_DIR, 'shards');
    const files = fs.readdirSync(shardsDir)
      .filter((f) => /^shard_\d+\.mp4$/.test(f))
      .sort()
      .map((f) => path.join(shardsDir, f));
    if (!files.length) throw new Error(`No shard_*.mp4 files found in ${shardsDir}`);
    const finalMp4 = path.join(OUT_DIR, 'episode_full.mp4');
    concatVideos(files, finalMp4, path.join(OUT_DIR, 'master_audio.wav'));
    console.log(`[Render] Assembled full episode -> ${finalMp4}`);
    return;
  }

  const { server, url } = await startStaticServer();
  const browser = await launchBrowser();

  try {
    if (args.mode === 'thumbnails') {
      const page = await setupPage(browser, url, timeline, 'landscape', 1280, 720);
      for (let v = 1; v <= 3; v++) {
        const b64 = await page.evaluate((variant) => window.__captureThumb(variant), v);
        const outPng = path.join(OUT_DIR, `thumb_0${v}.png`);
        fs.writeFileSync(outPng, Buffer.from(b64, 'base64'));
        console.log(`[Render] Saved thumbnail -> ${outPng}`);
      }
      await page.close();
      return;
    }

    if (args.mode === 'landscape') {
      const fps = cfg.episode.fps || 24;
      const W = cfg.episode.landscape_width || 1280;
      const H = cfg.episode.landscape_height || 720;
      let totalFrames = Math.ceil(timeline.duration * fps);
      if (args.maxFrames) totalFrames = Math.min(totalFrames, args.maxFrames);

      if (args.shard) {
        const [idxStr, totalStr] = args.shard.split('/');
        const shardIdx = parseInt(idxStr, 10);
        const shardTotal = parseInt(totalStr, 10);
        const chunk = Math.ceil(totalFrames / shardTotal);
        const f0 = shardIdx * chunk;
        const f1 = Math.min(totalFrames, f0 + chunk);
        const shardsDir = path.join(OUT_DIR, 'shards');
        fs.mkdirSync(shardsDir, { recursive: true });
        const shardMp4 = path.join(shardsDir, `shard_${String(shardIdx).padStart(2, '0')}.mp4`);
        if (f0 >= f1) {
          console.log(`[Render] Shard ${args.shard} has 0 frames, skipping.`);
          return;
        }
        await renderRangeParallel({
          browser, url, timeline, mode: 'landscape', width: W, height: H, fps,
          totalFrames: f1 - f0, tOffset: f0 / fps, outMp4: shardMp4,
          workers: args.workers, label: `shard${shardIdx}`, audioPath: null,
        });
        console.log(`[Render] Finished shard ${args.shard} -> ${shardMp4}`);
      } else {
        const outMp4 = path.join(OUT_DIR, 'episode_full.mp4');
        await renderRangeParallel({
          browser, url, timeline, mode: 'landscape', width: W, height: H, fps,
          totalFrames, tOffset: 0, outMp4,
          workers: args.workers, label: 'full', audioPath: path.join(OUT_DIR, 'master_audio.wav'),
        });
        console.log(`[Render] Finished full episode -> ${outMp4}`);
      }
      return;
    }

    if (args.mode === 'shorts') {
      const fps = cfg.episode.short_fps || 24;
      const W = cfg.episode.short_width || 1080;
      const H = cfg.episode.short_height || 1920;
      const shorts = timeline.shorts || [];
      const selected = args.shortIdx ? shorts.filter((s) => s.index === args.shortIdx) : shorts;

      for (const sh of selected) {
        let totalFrames = Math.ceil(sh.duration * fps);
        if (args.maxFrames) totalFrames = Math.min(totalFrames, args.maxFrames);
        const outMp4 = path.join(OUT_DIR, `short_${String(sh.index).padStart(2, '0')}.mp4`);
        const audioPath = path.join(OUT_DIR, `short_${String(sh.index).padStart(2, '0')}_audio.wav`);
        await renderRangeParallel({
          browser, url, timeline, mode: 'short', width: W, height: H, fps,
          totalFrames, tOffset: sh.start, outMp4,
          workers: args.workers, label: `short${sh.index}`, shortMeta: sh, audioPath,
        });
        console.log(`[Render] Finished vertical Short #${sh.index} -> ${outMp4}`);
      }
      return;
    }

    throw new Error(`Unknown --mode '${args.mode}'`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[Render ERROR]', err);
  process.exit(1);
});
