# FNAF What-If Studio

Automated end-to-end **8–9 minute 3D/2.5D TOI-style FNAF "What If" YouTube Episode & Vertical Shorts Factory**.

Runs on a **free GitHub Actions cron schedule every 3 days** (or on-demand with any custom topic), generating:
- **1 Full 8–9 min (`1280×720 @ 24fps`) Episode** with auto-generated YouTube chapters
- **3 Native `9:16` (`1080×1920 @ 24fps`) Vertical YouTube Shorts** with animated karaoke captions & top viral hook banner
- **3 Custom `16:9` High-CTR Thumbnails** (`thumb_01.png`–`thumb_03.png`)
- **Automatic YouTube upload** with staggered Shorts release (`+18h`, `+42h`, `+66h`)

---

## Architecture & Upgrades

| Stage | Engine / Model | What It Does |
| --- | --- | --- |
| **1. Script & Storyboard Director** | **Gemini 4 Neon** (`gemini-4-neon`, fallback `gemini-4-carbon` / `gemini-3.8-flash`) | Writes a ~1,450-word, 34-scene TOI-style FNAF "What If" script with per-line acting directions, camera framing, animatronic staging, 3 Shorts slices, chapters, and thumbnail hooks. |
| **2. Expressive Voice Acting** | **Gemini 3.8 Flash TTS** (`gemini-3.8-flash-tts`, fallback `gemini-3.8-flash-lite-tts` → optional ElevenLabs → free `edge-tts`) | Delivers human-grade YouTube storytelling using per-line acting directions (whispers, deadpan comedy, breathless chase energy, warm twists) + inline `<laugh>`, `<sigh>`, `<short pause>` tags, mixed with adaptive FNAF BGM/SFX and broadcast mastered to **-14 LUFS**. |
| **3. V3 Hybrid TOI Visual Engine** | **Three.js + Headless Chrome** (6-runner parallel Actions matrix) | Hand-illustrated 2.5D shadow-casting character cards (continuous `#22144a` ink contour, 5-finger hands, side-profile sprint, custom silhouette depth shaders) staged inside 6 densely dressed 3D sets with `2048px` `PCFSoftShadowMap` lighting. |
| **4. Native Vertical Shorts** | Same V3 Engine in `short` mode (`1080×1920`) | Re-frames every 3D camera natively for mobile (wider vertical FOV — never ugly cropped landscape!), adds animated word-by-word karaoke captions, and slices mastered audio. |
| **5. YouTube Publisher** | YouTube Data API v3 (`04_upload_youtube.py`) | Uploads the full episode + custom thumbnail + 3 Shorts linking back to the full video, then commits the updated `config/topics.json` queue back to `main`. |

---

## 3-Minute Setup

### 1. Add GitHub Secrets (`Settings → Secrets and variables → Actions`)

| Secret | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | **Required** | Powers **Gemini 4 Neon** (script/director) AND **Gemini 3.8 Flash TTS** (expressive narration) with one key from [Google AI Studio](https://aistudio.google.com/). |
| `YOUTUBE_CLIENT_ID` | Optional | Auto-uploads full episodes + Shorts to your YouTube channel. |
| `YOUTUBE_CLIENT_SECRET` | Optional | OAuth client secret for YouTube Data API v3. |
| `YOUTUBE_REFRESH_TOKEN` | Optional | Generated once via `python3 scripts/get_youtube_token.py client_secrets.json`. |
| `ELEVENLABS_API_KEY` | Optional | Only needed if you select `elevenlabs` as the TTS provider. |

> **Note:** If you don't add YouTube secrets yet, the workflow still runs completely and saves `episode_full.mp4`, `short_01.mp4`–`short_03.mp4`, and `thumb_01.png`–`thumb_03.png` as downloadable GitHub Actions artifacts!

### 2. Trigger Your First Episode
1. Open the **Actions** tab → **Produce & Publish FNAF What-If Episode** → **Run workflow**.
2. Leave `topic` blank to produce the next queued episode in `config/topics.json` (starts with *"What If You Had 100 LIVES in FNAF 2?"*), or type any custom FNAF "What If" idea!
3. Choose `privacy`: start with `private` to preview on YouTube Studio, or pick `scheduled` to publish the full video immediately and drip-release the 3 Shorts at `+18h`, `+42h`, and `+66h`.

### 3. Let the Cron Run Every 3 Days
The workflow runs automatically on `0 14 */3 * *` (every 3 days at 14:00 UTC) and advances through the 12 built-in viral FNAF "What If" seeds in [`config/topics.json`](config/topics.json). Add as many new ideas to `config/topics.json` as you like!

---

## Local Development & Smoke Test

```bash
pip install -r requirements.txt
npm install

# Fast offline smoke test (no API key needed):
npm run smoke-test

# Full local episode run (requires GEMINI_API_KEY):
export GEMINI_API_KEY="your-key"
npm run generate
npm run audio
npm run thumbnails
npm run render
npm run shorts
```

---

## Project Layout

```text
├── config/
│   ├── studio.config.json        # Gemini 4 / 3.8 TTS models, voice persona, render & YouTube defaults
│   └── topics.json               # 12 queued viral FNAF "What If" episode seeds
├── engine/
│   ├── char_cards.js             # 10 V3 illustrated shadow-casting 2.5D character cards
│   ├── sets_v3.js                # 6 densely dressed 3D sets (Office, Dining, Parts & Service, Prize Corner, Exit, Bus Stop)
│   ├── director.js               # Data-driven 16:9 + 9:16 camera & scene director
│   └── engine.html               # WebGL + 2D overlay host (VHS rewind, 6:00 AM, vertical karaoke captions)
├── scripts/
│   ├── 01_generate_episode.py    # Gemini 4 Neon 8-9 min storyboard & script writer
│   ├── 02_synthesize_audio.py    # Gemini 3.8 Flash TTS + adaptive FNAF score + SFX + -14 LUFS mastering
│   ├── 03_render_video.js        # Parallel Headless Chrome + Three.js + FFmpeg piped renderer
│   ├── 04_upload_youtube.py      # YouTube Data API v3 uploader + staggered Shorts scheduler
│   └── get_youtube_token.py      # One-time local YouTube OAuth helper
└── .github/workflows/
    ├── produce_episode.yml       # Every-3-days 6-shard parallel production & publish pipeline
    └── smoke_test.yml            # Offline CI verification on every push
```
