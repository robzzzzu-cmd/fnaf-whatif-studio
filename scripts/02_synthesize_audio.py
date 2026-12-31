#!/usr/bin/env python3
"""
Step 2: Expressive Voiceover Synthesis (Gemini 3.8 Flash TTS) + Adaptive FNAF Score + SFX + Mastering
- Primary TTS: Gemini 3.8 Flash TTS (acting directions + inline vocal tags like <laugh>, <sigh>, <short pause>)
- Optional TTS: ElevenLabs (when ELEVENLABS_API_KEY is set & provider=elevenlabs)
- Free Fallback: Microsoft Edge-TTS (for offline/CI smoke tests)
- Outputs:
    output/master_audio.wav        (-14 LUFS broadcast mastered stereo mix)
    output/short_01_audio.wav ..   (sliced audio tracks for the 3 vertical Shorts)
    output/timeline.json           (exact frame-accurate scene & karaoke caption timings)
"""

import argparse
import asyncio
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path

import numpy as np
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config" / "studio.config.json"

VOCAL_TAG_RE = re.compile(r"<[^>]+>")


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def strip_vocal_tags(text: str) -> str:
    """Remove Gemini 3.8 TTS inline vocal tags (<laugh>, <sigh>, <short pause>) for captions/edge-tts."""
    cleaned = VOCAL_TAG_RE.sub(" ", text)
    return re.sub(r"\s+", " ", cleaned).strip()


def run_ffmpeg(cmd: list[str]):
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed ({' '.join(cmd[:6])}...): {res.stderr[-500:]}")


def convert_to_wav_48k_mono(src: Path, dst: Path, trim_silence: bool = True):
    af = "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse"
    cmd = ["ffmpeg", "-y", "-i", str(src), "-ar", "48000", "-ac", "1"]
    if trim_silence:
        cmd += ["-af", af]
    cmd += ["-sample_fmt", "s16", str(dst)]
    try:
        run_ffmpeg(cmd)
    except RuntimeError:
        # Fallback without silenceremove if clip is very short
        run_ffmpeg(["ffmpeg", "-y", "-i", str(src), "-ar", "48000", "-ac", "1", "-sample_fmt", "s16", str(dst)])


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def estimate_word_timings(text: str, duration: float) -> list[dict]:
    """Phoneme/character-weighted word timing alignment for tight vertical Shorts karaoke captions."""
    clean = strip_vocal_tags(text)
    words = [w for w in clean.split() if w]
    if not words:
        return []
    weights = []
    for w in words:
        alnum = max(1, len(re.sub(r"[^A-Za-z0-9]", "", w)))
        punct_bonus = 2.2 if w.endswith((".", "!", "?", "—")) else (1.1 if w.endswith((",", ";", ":")) else 0.0)
        weights.append(alnum + punct_bonus)
    total_w = sum(weights) or 1.0
    out = []
    cursor = 0.0
    for w, wt in zip(words, weights):
        dur = duration * (wt / total_w)
        out.append({"word": w, "start": round(cursor, 3), "end": round(cursor + dur, 3)})
        cursor += dur
    return out


def find_silence_split(arr: np.ndarray, sr: int, target_sec: float, window_sec: float = 1.8) -> int:
    """Snap a proportional scene boundary to the quietest 60ms pause trough within +/- window_sec."""
    n = len(arr)
    center = int(target_sec * sr)
    lo = max(int(0.35 * sr), center - int(window_sec * sr))
    hi = min(n - int(0.35 * sr), center + int(window_sec * sr))
    if hi <= lo:
        return max(0, min(n, center))
    step = int(0.02 * sr)  # 20ms stride
    win = int(0.06 * sr)   # 60ms RMS window
    best_pos = center
    best_score = float("inf")
    for pos in range(lo, hi, step):
        seg = arr[pos : min(n, pos + win)]
        if len(seg) == 0:
            continue
        rms = float(np.sqrt(np.mean(seg * seg)))
        # Mild proximity preference so equally silent spots stay near proportional boundary
        dist_pen = 0.004 * abs(pos - center) / (window_sec * sr)
        score = rms + dist_pen
        if score < best_score:
            best_score = score
            best_pos = pos + win // 2
    return best_pos


def synth_gemini_tts_parts(
    client,
    models: list[str],
    exhausted_models: set[str],
    voice_name: str,
    scene_items: list[tuple[str, str]],
    dst_wav: Path,
) -> str:
    """Synthesize 1 or more scenes in a single Gemini 3.8 TTS v1beta request (stays within Free Tier 10 RPD!)."""
    from google.genai import types
    import time

    parts = []
    for idx, (text, acting_direction) in enumerate(scene_items):
        style = (acting_direction or "energetic engaging YouTube storyteller").strip()[:120]
        spoken = text.strip()
        if idx < len(scene_items) - 1 and not spoken.endswith("<short pause>"):
            spoken = f"{spoken} <short pause>"
        parts.append(types.Part(text=spoken, speech_metadata=types.SpeechMetadata(style=style)))

    contents = [types.Content(role="user", parts=parts)]

    last_err = None
    for model_name in models:
        if model_name in exhausted_models:
            continue
        for attempt in range(4):
            try:
                resp = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        response_modalities=["AUDIO"],
                        speech_config=types.SpeechConfig(
                            voice_config=types.VoiceConfig(
                                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                    voice_name=voice_name
                                )
                            )
                        ),
                    ),
                )
                audio_part = None
                for cand in (resp.candidates or []):
                    for part in (cand.content.parts or []):
                        if getattr(part, "inline_data", None) and part.inline_data.data:
                            audio_part = part.inline_data
                            break
                    if audio_part:
                        break
                if not audio_part:
                    raise RuntimeError(f"No audio inline_data returned by {model_name}")

                raw_bytes = audio_part.data
                mime = (audio_part.mime_type or "").lower()
                tmp_raw = dst_wav.with_suffix(".raw_in")

                if raw_bytes[:4] in (b"RIFF", b"ID3\x03", b"OggS", b"fLaC") or "wav" in mime:
                    tmp_raw.write_bytes(raw_bytes)
                    convert_to_wav_48k_mono(tmp_raw, dst_wav)
                    tmp_raw.unlink(missing_ok=True)
                else:
                    rate_match = re.search(r"rate=(\d+)", mime)
                    sr = int(rate_match.group(1)) if rate_match else 24000
                    tmp_wav = dst_wav.with_suffix(".pcm.wav")
                    with wave.open(str(tmp_wav), "wb") as wf:
                        wf.setnchannels(1)
                        wf.setsampwidth(2)
                        wf.setframerate(sr)
                        wf.writeframes(raw_bytes)
                    convert_to_wav_48k_mono(tmp_wav, dst_wav)
                    tmp_wav.unlink(missing_ok=True)

                return model_name
            except Exception as exc:
                err_str = str(exc)
                last_err = exc
                m_delay = re.search(r"retryDelay['\"]?\s*[:=]\s*['\"]?(\d+)", err_str)
                delay_val = float(m_delay.group(1)) if m_delay else 0.0
                # If daily quota is exhausted or model unavailable, skip immediately — never sleep!
                if (
                    "PerDay" in err_str
                    or "per day" in err_str.lower()
                    or "limit: 0" in err_str
                    or "404" in err_str
                    or "NOT_FOUND" in err_str
                    or delay_val > 120
                ):
                    print(f"[TTS] {model_name} daily quota exhausted or unavailable; switching immediately to next model.", file=sys.stderr)
                    exhausted_models.add(model_name)
                    break
                if ("429" in err_str or "RESOURCE_EXHAUSTED" in err_str or "503" in err_str or "UNAVAILABLE" in err_str) and attempt < 3:
                    wait_s = min(35.0, delay_val + 2.0) if delay_val > 0 else (8.0 * (attempt + 1))
                    print(f"[TTS] {model_name} per-minute rate limit/busy; waiting {wait_s:.0f}s (attempt {attempt + 1}/4)...", file=sys.stderr)
                    time.sleep(wait_s)
                    continue
                print(f"[TTS] Gemini model {model_name} failed ({exc}); trying next...", file=sys.stderr)
                break

    raise RuntimeError(f"Gemini TTS failed: {last_err}")


def synth_elevenlabs(text: str, dst_wav: Path, voice_id: str) -> list[dict]:
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY is not set")
    clean = strip_vocal_tags(text)
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({
        "text": clean,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.45, "similarity_boost": 0.78, "style": 0.35},
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
    )
    tmp_mp3 = dst_wav.with_suffix(".mp3")
    with urllib.request.urlopen(req, timeout=60) as resp:
        tmp_mp3.write_bytes(resp.read())
    convert_to_wav_48k_mono(tmp_mp3, dst_wav)
    tmp_mp3.unlink(missing_ok=True)
    return estimate_word_timings(clean, wav_duration(dst_wav))


async def _edge_tts_async(text: str, voice: str, tmp_mp3: Path) -> list[dict]:
    import edge_tts

    comm = edge_tts.Communicate(text, voice, rate="+6%")
    words = []
    with open(tmp_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / 1e7
                dur = chunk["duration"] / 1e7
                words.append({"word": chunk["text"], "start": round(start, 3), "end": round(start + dur, 3)})
    return words


def synth_edge_tts(text: str, voice: str, dst_wav: Path) -> list[dict]:
    import time
    clean = strip_vocal_tags(text)
    tmp_mp3 = dst_wav.with_suffix(".mp3")
    voices = [voice, "en-US-GuyNeural", "en-US-ChristopherNeural"]
    last_err = None
    for attempt in range(3):
        v = voices[min(attempt, len(voices) - 1)]
        try:
            words = asyncio.run(_edge_tts_async(clean, v, tmp_mp3))
            convert_to_wav_48k_mono(tmp_mp3, dst_wav, trim_silence=False)
            tmp_mp3.unlink(missing_ok=True)
            dur = wav_duration(dst_wav)
            if not words:
                words = estimate_word_timings(clean, dur)
            return words
        except Exception as exc:
            last_err = exc
            tmp_mp3.unlink(missing_ok=True)
            time.sleep(1.0 * (attempt + 1))
    raise RuntimeError(f"edge-tts failed after 3 attempts: {last_err}")


def synth_synthetic_voice(text: str, dst_wav: Path, sr: int = 48000) -> list[dict]:
    """Deterministic zero-network placeholder vocal cadence for offline CI smoke tests."""
    clean = strip_vocal_tags(text)
    word_count = max(1, len(clean.split()))
    dur = max(1.2, word_count * 0.34)
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float32) / sr
    # Soft warm cadence envelope simulating speech syllables
    syllables = 0.5 + 0.5 * np.sin(2.0 * np.pi * 4.5 * t)
    sig = (0.14 * np.sin(2.0 * np.pi * 165.0 * t) + 0.06 * np.sin(2.0 * np.pi * 330.0 * t)) * syllables
    fade = min(int(0.08 * sr), n // 4)
    if fade > 0:
        sig[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        sig[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    wavfile.write(str(dst_wav), sr, np.clip(sig * 32767.0, -32768, 32767).astype(np.int16))
    return estimate_word_timings(clean, dur)


def group_caption_cards(words: list[dict], max_words: int = 4) -> list[dict]:
    """Chunk words into crisp 3-4 word viral vertical Shorts caption cards."""
    cards = []
    for i in range(0, len(words), max_words):
        chunk = words[i : i + max_words]
        if not chunk:
            continue
        cards.append({
            "start": chunk[0]["start"],
            "end": chunk[-1]["end"],
            "words": chunk,
        })
    return cards


def synthesize_bgm_and_sfx(scenes: list[dict], total_sec: float, sr: int = 48000) -> np.ndarray:
    """Generate adaptive procedural FNAF dark score + iconic SFX in stereo 48kHz float32."""
    n = int(math.ceil(total_sec * sr))
    L = np.zeros(n, dtype=np.float32)
    R = np.zeros(n, dtype=np.float32)

    for sc in scenes:
        i0 = max(0, int(sc["start"] * sr))
        i1 = min(n, int(sc["end"] * sr))
        seg_len = i1 - i0
        if seg_len <= 0:
            continue
        t = np.arange(seg_len, dtype=np.float32) / sr
        mood = sc.get("bgm_mood", "suspense")

        # Smooth crossfade envelope on scene edges
        fade = min(int(0.35 * sr), seg_len // 4)
        env = np.ones(seg_len, dtype=np.float32)
        if fade > 0:
            env[:fade] = np.linspace(0.0, 1.0, fade, dtype=np.float32)
            env[-fade:] = np.linspace(1.0, 0.0, fade, dtype=np.float32)

        if mood == "speedrun":
            # Energetic 124 BPM chiptune/synth bass pulse
            beat = (t * (124.0 / 60.0))
            step = np.floor(beat * 2).astype(np.int32) % 8
            notes = np.array([110.0, 110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0], dtype=np.float32)
            freq = notes[step]
            phase = np.cumsum(2.0 * np.pi * freq / sr)
            bass = 0.09 * np.tanh(1.8 * np.sin(phase))
            kick_t = (beat % 1.0)
            kick = 0.10 * np.sin(2.0 * np.pi * (90.0 * np.exp(-kick_t * 16.0)) * kick_t) * np.exp(-kick_t * 10.0)
            sig_l = (bass + kick) * env
            sig_r = (bass * 0.92 + kick) * env
        elif mood == "emotional":
            # Warm music-box arpeggio (A minor -> F major -> C major -> G major)
            step = np.floor(t * 3.0).astype(np.int32) % 8
            arp = np.array([440.0, 523.25, 659.25, 523.25, 349.23, 440.0, 523.25, 392.0], dtype=np.float32)
            note_t = (t * 3.0) % 1.0
            bell = 0.075 * np.sin(2.0 * np.pi * arp[step] * t) * np.exp(-note_t * 4.5)
            pad = 0.055 * (np.sin(2.0 * np.pi * 220.0 * t) + 0.6 * np.sin(2.0 * np.pi * 261.63 * t))
            sig_l = (bell + pad) * env
            sig_r = (bell * 0.85 + pad) * env
        elif mood == "victory":
            # Warm sunrise major chord swell
            pad = 0.065 * (
                np.sin(2.0 * np.pi * 261.63 * t)
                + 0.7 * np.sin(2.0 * np.pi * 329.63 * t)
                + 0.6 * np.sin(2.0 * np.pi * 392.00 * t)
                + 0.4 * np.sin(2.0 * np.pi * 523.25 * t)
            )
            sig_l = pad * env
            sig_r = pad * env
        elif mood == "cliffhanger":
            # Deep ominous sub-bass + eerie tritone shimmer
            sub = 0.11 * np.sin(2.0 * np.pi * 55.0 * t)
            shimmer = 0.045 * np.sin(2.0 * np.pi * 311.13 * t) * (0.5 + 0.5 * np.sin(2.0 * np.pi * 0.7 * t))
            sig_l = (sub + shimmer) * env
            sig_r = (sub - shimmer * 0.8) * env
        else:
            # Classic FNAF suspense drone + slow heartbeat pulse
            drone = 0.075 * np.sin(2.0 * np.pi * 65.41 * t) + 0.045 * np.sin(2.0 * np.pi * 98.0 * t)
            pulse = 0.55 + 0.45 * np.sin(2.0 * np.pi * 0.5 * t)
            eerie = 0.025 * np.sin(2.0 * np.pi * 311.13 * t + 0.6 * np.sin(2.0 * np.pi * 0.25 * t))
            sig_l = (drone * pulse + eerie) * env
            sig_r = (drone * pulse - eerie * 0.7) * env

        L[i0:i1] += sig_l
        R[i0:i1] += sig_r

        # Procedural SFX triggers
        sfx_list = sc.get("sfx") or []
        if sc.get("rewind_beat") and "rewind" not in sfx_list:
            sfx_list = list(sfx_list) + ["rewind"]
        if sc.get("six_am_beat") and "six_am" not in sfx_list:
            sfx_list = list(sfx_list) + ["six_am"]

        for sfx in sfx_list:
            if sfx == "rewind":
                pos = int((sc["start"] + sc["duration"] * 0.56) * sr)
                dur_s = min(int(1.2 * sr), n - pos)
                if dur_s > 0:
                    rt = np.arange(dur_s, dtype=np.float32) / sr
                    sweep = np.sin(2.0 * np.pi * (180.0 + 1600.0 * (rt ** 2)) * rt) * np.exp(-rt * 1.4)
                    thud = np.sin(2.0 * np.pi * 70.0 * np.exp(-rt * 8.0) * rt) * np.exp(-rt * 6.0)
                    mix = 0.22 * (sweep * 0.6 + thud)
                    L[pos : pos + dur_s] += mix
                    R[pos : pos + dur_s] += mix
            elif sfx == "six_am":
                pos = int((sc["start"] + 0.2) * sr)
                chime_notes = [523.25, 659.25, 587.33, 392.0]
                for ci, f0 in enumerate(chime_notes):
                    cpos = pos + int(ci * 0.55 * sr)
                    cdur = min(int(0.8 * sr), n - cpos)
                    if cdur > 0:
                        ct = np.arange(cdur, dtype=np.float32) / sr
                        bell = 0.18 * (np.sin(2.0 * np.pi * f0 * ct) + 0.4 * np.sin(2.0 * np.pi * f0 * 2.0 * ct)) * np.exp(-ct * 3.5)
                        L[cpos : cpos + cdur] += bell
                        R[cpos : cpos + cdur] += bell
            elif sfx == "klaxon":
                pos = int((sc["start"] + 0.15) * sr)
                kdur = min(int(2.2 * sr), n - pos)
                if kdur > 0:
                    kt = np.arange(kdur, dtype=np.float32) / sr
                    alarm = 0.08 * np.sign(np.sin(2.0 * np.pi * 440.0 * kt)) * (0.5 + 0.5 * np.sin(2.0 * np.pi * 2.2 * kt)) * np.exp(-kt * 0.7)
                    L[pos : pos + kdur] += alarm
                    R[pos : pos + kdur] += alarm
            elif sfx == "music_box":
                pos = int((sc["start"] + 0.1) * sr)
                mb_notes = [659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 659.25]
                for ci, f0 in enumerate(mb_notes):
                    cpos = pos + int(ci * 0.42 * sr)
                    cdur = min(int(0.6 * sr), n - cpos)
                    if cdur > 0:
                        ct = np.arange(cdur, dtype=np.float32) / sr
                        note = 0.12 * np.sin(2.0 * np.pi * f0 * ct) * np.exp(-ct * 5.2)
                        L[cpos : cpos + cdur] += note
                        R[cpos : cpos + cdur] += note * 0.85
            elif sfx == "jumpscare":
                pos = int((sc["start"] + 0.15) * sr)
                jdur = min(int(0.65 * sr), n - pos)
                if jdur > 0:
                    jt = np.arange(jdur, dtype=np.float32) / sr
                    rng = np.random.default_rng(42)
                    noise = rng.uniform(-1.0, 1.0, jdur).astype(np.float32)
                    screech = np.sin(2.0 * np.pi * 880.0 * jt) * 0.5 + noise * 0.5
                    hit = 0.19 * screech * np.exp(-jt * 4.5)
                    L[pos : pos + jdur] += hit
                    R[pos : pos + jdur] += hit

    return np.stack([L, R], axis=1)


def format_timestamp(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


def main():
    parser = argparse.ArgumentParser(description="Synthesize Gemini 3.8 Flash TTS narration + FNAF audio mix.")
    parser.add_argument("--episode", type=str, default=str(ROOT / "output" / "episode.json"))
    parser.add_argument("--provider", choices=["auto", "gemini", "elevenlabs", "edge-tts", "synthetic"], default="auto")
    parser.add_argument("--out-dir", type=str, default=str(ROOT / "output"))
    args = parser.parse_args()

    cfg = load_json(CONFIG_PATH)
    episode = load_json(Path(args.episode))
    out_dir = Path(args.out_dir)
    cache_dir = out_dir / "_vo_cache"
    cache_dir.mkdir(parents=True, exist_ok=True)

    sr = int(cfg["audio"].get("sample_rate", 48000))
    provider = args.provider
    if provider == "auto":
        if os.environ.get("GEMINI_API_KEY", "").strip():
            provider = "gemini"
        elif os.environ.get("ELEVENLABS_API_KEY", "").strip():
            provider = "elevenlabs"
        else:
            provider = "edge-tts"
    print(f"[Audio] Voiceover provider selected: {provider}")

    gemini_client = None
    gemini_models = [
        cfg["gemini"].get("tts_model", "gemini-3.8-flash-tts"),
        cfg["gemini"].get("tts_fallback_model", "gemini-3.8-flash-lite-tts"),
    ] + list(cfg["gemini"].get("tts_extra_fallbacks", []))
    gemini_voice = cfg["gemini"].get("tts_voice", "Charon")
    gemini_persona = cfg["gemini"].get("tts_narrator_persona", "Expressive YouTube storyteller.")
    edge_voice = cfg["audio"].get("edge_tts_fallback_voice", "en-US-AndrewMultilingualNeural")
    eleven_voice = os.environ.get("ELEVENLABS_VOICE_ID", "pNInz6obpgDQGcFmaJgB")

    if provider == "gemini":
        from google import genai
        from google.genai import types
        gemini_client = genai.Client(
            api_key=os.environ["GEMINI_API_KEY"].strip(),
            http_options=types.HttpOptions(api_version="v1beta"),
        )

    # Step A: Synthesize narration (for Gemini 3.8 TTS, batch ~6 scenes per Act = only 5-6 API calls total!)
    timeline_scenes = []
    voice_segments = []
    cursor = 0.25  # small clean lead-in
    exhausted_models: set[str] = set()
    active_tts_model = provider

    if provider == "gemini":
        all_scenes = episode["scenes"]
        batch_size = 6  # ~34 scenes / 6 = 6 requests total (fits inside Free Tier 10 RPD!)
        for b_start in range(0, len(all_scenes), batch_size):
            batch = all_scenes[b_start : b_start + batch_size]
            act_num = (b_start // batch_size) + 1
            total_acts = math.ceil(len(all_scenes) / batch_size)

            scene_texts = []
            scene_items = []
            for sc in batch:
                txt = " ".join(ln["text"].strip() for ln in sc["lines"] if ln.get("text"))
                direction = "; ".join(dict.fromkeys(ln.get("acting_direction", "Expressive storyteller") for ln in sc["lines"]))
                scene_texts.append(txt)
                scene_items.append((txt, direction))

            key_raw = f"gemini_act|{gemini_voice}|" + "|".join(f"{t}::{d}" for t, d in scene_items)
            h = hashlib.sha1(key_raw.encode("utf-8")).hexdigest()[:16]
            act_wav = cache_dir / f"act_{h}.wav"

            batch_ok = False
            if act_wav.exists():
                batch_ok = True
                print(f"[Audio] Act {act_num}/{total_acts} loaded from cache.")
            else:
                try:
                    used_model = synth_gemini_tts_parts(
                        gemini_client, gemini_models, exhausted_models, gemini_voice, scene_items, act_wav
                    )
                    active_tts_model = used_model
                    batch_ok = True
                    print(f"[Audio] Synthesized Act {act_num}/{total_acts} ({len(batch)} scenes) with {used_model} ({wav_duration(act_wav):.1f}s)")
                except Exception as exc:
                    print(f"[TTS] Act {act_num}/{total_acts} Gemini batch failed ({exc}); falling back per scene.", file=sys.stderr)

            if batch_ok:
                rate, data = wavfile.read(str(act_wav))
                if data.ndim > 1:
                    data = data.mean(axis=1)
                arr = data.astype(np.float32) / 32768.0
                act_dur = len(arr) / float(rate)

                # Compute proportional character weights per scene & snap split points to natural silence troughs
                weights = [max(1, len(strip_vocal_tags(t))) for t in scene_texts]
                total_w = float(sum(weights))
                splits = [0]
                cum_w = 0.0
                for wi in range(len(batch) - 1):
                    cum_w += weights[wi]
                    target_t = act_dur * (cum_w / total_w)
                    sp = find_silence_split(arr, rate, target_t, window_sec=1.8)
                    sp = max(splits[-1] + int(0.4 * rate), min(len(arr) - int(0.4 * rate), sp))
                    splits.append(sp)
                splits.append(len(arr))

                for bi, sc in enumerate(batch):
                    s_idx = b_start + bi
                    sc_start = cursor
                    seg_arr = arr[splits[bi] : splits[bi + 1]]
                    seg_wav = cache_dir / f"seg_{h}_{bi}.wav"
                    wavfile.write(str(seg_wav), rate, np.clip(seg_arr * 32767.0, -32768, 32767).astype(np.int16))
                    dur = len(seg_arr) / float(rate)
                    rel_words = estimate_word_timings(scene_texts[bi], dur)
                    sc_words = [
                        {"word": w["word"], "start": round(cursor + w["start"], 3), "end": round(cursor + w["end"], 3)}
                        for w in rel_words
                    ]
                    voice_segments.append((cursor, seg_wav))
                    cursor += dur + 0.16
                    sc_end = max(sc_start + 1.8, cursor)
                    cursor = sc_end

                    sc_out = dict(sc)
                    sc_out["index"] = s_idx
                    sc_out["start"] = round(sc_start, 3)
                    sc_out["end"] = round(sc_end, 3)
                    sc_out["duration"] = round(sc_end - sc_start, 3)
                    sc_out["captions"] = group_caption_cards(sc_words, max_words=4)
                    timeline_scenes.append(sc_out)
                continue

            # Fallback per scene if all Gemini models were unavailable for this Act
            for bi, sc in enumerate(batch):
                s_idx = b_start + bi
                sc_start = cursor
                txt = scene_texts[bi]
                fb_wav = cache_dir / f"fb_{h}_{bi}.wav"
                try:
                    rel_words = synth_edge_tts(txt, edge_voice, fb_wav)
                except Exception:
                    rel_words = synth_synthetic_voice(txt, fb_wav, sr=sr)
                dur = wav_duration(fb_wav)
                sc_words = [
                    {"word": w["word"], "start": round(cursor + w["start"], 3), "end": round(cursor + w["end"], 3)}
                    for w in rel_words
                ]
                voice_segments.append((cursor, fb_wav))
                cursor += dur + 0.20
                sc_end = max(sc_start + 1.8, cursor)
                cursor = sc_end
                sc_out = dict(sc)
                sc_out["index"] = s_idx
                sc_out["start"] = round(sc_start, 3)
                sc_out["end"] = round(sc_end, 3)
                sc_out["duration"] = round(sc_end - sc_start, 3)
                sc_out["captions"] = group_caption_cards(sc_words, max_words=4)
                timeline_scenes.append(sc_out)
    else:
        for s_idx, sc in enumerate(episode["scenes"]):
            sc_start = cursor
            sc_words = []
            for l_idx, ln in enumerate(sc["lines"]):
                text = ln["text"]
                direction = ln.get("acting_direction", "Expressive storyteller")
                pause = float(ln.get("pause", 0.24))

                key_raw = f"{provider}|{direction}|{text}"
                h = hashlib.sha1(key_raw.encode("utf-8")).hexdigest()[:16]
                wav_path = cache_dir / f"{h}.wav"
                meta_path = cache_dir / f"{h}.json"

                if wav_path.exists() and meta_path.exists():
                    rel_words = load_json(meta_path)
                else:
                    try:
                        if provider == "elevenlabs":
                            rel_words = synth_elevenlabs(text, wav_path, eleven_voice)
                        elif provider == "synthetic":
                            rel_words = synth_synthetic_voice(text, wav_path, sr=sr)
                        else:
                            rel_words = synth_edge_tts(text, edge_voice, wav_path)
                    except Exception as exc:
                        print(f"[TTS] Provider '{provider}' failed on {sc['id']}:{l_idx} ({exc}); using offline synthetic track.", file=sys.stderr)
                        rel_words = synth_synthetic_voice(text, wav_path, sr=sr)
                    with open(meta_path, "w", encoding="utf-8") as mf:
                        json.dump(rel_words, mf)

                dur = wav_duration(wav_path)
                for w in rel_words:
                    sc_words.append({
                        "word": w["word"],
                        "start": round(cursor + w["start"], 3),
                        "end": round(cursor + w["end"], 3),
                    })
                voice_segments.append((cursor, wav_path))
                cursor += dur + pause
            if (s_idx + 1) % 5 == 0 or s_idx == len(episode["scenes"]) - 1:
                print(f"[Audio] Synthesized scene {s_idx + 1}/{len(episode['scenes'])} ({cursor:.1f}s so far)")

            sc_end = max(sc_start + 1.8, cursor + 0.18)
            cursor = sc_end

            sc_out = dict(sc)
            sc_out["index"] = s_idx
            sc_out["start"] = round(sc_start, 3)
            sc_out["end"] = round(sc_end, 3)
            sc_out["duration"] = round(sc_end - sc_start, 3)
            sc_out["captions"] = group_caption_cards(sc_words, max_words=4)
            timeline_scenes.append(sc_out)

    total_sec = round(cursor + 0.6, 3)
    print(f"[Audio] Total assembled runtime: {total_sec:.2f}s ({total_sec/60:.2f} min) across {len(timeline_scenes)} scenes.")

    # Step B: Assemble voice track into 48 kHz buffer
    total_samples = int(math.ceil(total_sec * sr))
    vo = np.zeros(total_samples, dtype=np.float32)
    for start_t, wav_path in voice_segments:
        rate, data = wavfile.read(str(wav_path))
        if data.ndim > 1:
            data = data.mean(axis=1)
        arr = data.astype(np.float32) / 32768.0
        pos = int(start_t * sr)
        end = min(total_samples, pos + len(arr))
        vo[pos:end] += arr[: end - pos]

    # Step C: Synthesize adaptive FNAF BGM + SFX with smooth voice ducking
    bgm_stereo = synthesize_bgm_and_sfx(timeline_scenes, total_sec, sr=sr)

    # Compute smooth voice activity envelope for sidechain ducking
    win = int(0.18 * sr)
    abs_vo = np.abs(vo)
    kernel = np.ones(win, dtype=np.float32) / win
    # Fast decimated envelope (100x faster than full-rate convolution on 9-minute arrays)
    hop = 480  # 10ms
    env_ds = np.sqrt(np.maximum(0.0, np.convolve(abs_vo[::hop] ** 2, np.ones(18) / 18.0, mode="same")))
    duck_gain_db = float(cfg["audio"].get("bgm_duck_db", -9.0))
    duck_lin = 10.0 ** (duck_gain_db / 20.0)
    speech_mask = np.clip((env_ds - 0.015) / 0.035, 0.0, 1.0)
    gain_ds = 1.0 - speech_mask * (1.0 - duck_lin)
    gain_full = np.interp(
        np.arange(total_samples, dtype=np.float32),
        np.arange(len(gain_ds), dtype=np.float32) * hop,
        gain_ds,
    ).astype(np.float32)

    mix_l = vo * 0.96 + bgm_stereo[:, 0] * gain_full
    mix_r = vo * 0.96 + bgm_stereo[:, 1] * gain_full
    peak = max(1e-5, float(max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r)))))
    if peak > 0.95:
        scale = 0.95 / peak
        mix_l *= scale
        mix_r *= scale

    raw_mix_path = out_dir / "_raw_mix.wav"
    stereo_i16 = np.clip(np.stack([mix_l, mix_r], axis=1) * 32767.0, -32768, 32767).astype(np.int16)
    wavfile.write(str(raw_mix_path), sr, stereo_i16)

    # Broadcast loudness normalize to -14 LUFS for YouTube
    master_wav = out_dir / "master_audio.wav"
    target_lufs = cfg["audio"].get("target_lufs", -14.0)
    run_ffmpeg([
        "ffmpeg", "-y", "-i", str(raw_mix_path),
        "-af", f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11",
        "-ar", str(sr), "-ac", "2", "-sample_fmt", "s16",
        str(master_wav),
    ])
    raw_mix_path.unlink(missing_ok=True)
    print(f"[Audio] Mastered broadcast mix -> {master_wav}")

    # Step D: Resolve YouTube chapters + slice vertical Shorts audio tracks
    chapters_out = []
    for ch in episode.get("chapters", []):
        idx = max(0, min(len(timeline_scenes) - 1, int(ch["scene_idx"])))
        t0 = timeline_scenes[idx]["start"] if idx > 0 else 0.0
        chapters_out.append({"time": format_timestamp(t0), "seconds": round(t0, 2), "title": ch["title"]})

    shorts_out = []
    for sh in episode.get("shorts", []):
        s0 = max(0, min(len(timeline_scenes) - 1, int(sh["start_scene_idx"])))
        s1 = max(s0, min(len(timeline_scenes) - 1, int(sh["end_scene_idx"])))
        t_start = timeline_scenes[s0]["start"]
        t_end = min(total_sec, timeline_scenes[s1]["end"])
        # Cap Shorts at 58.0 seconds for YouTube Shorts eligibility
        if t_end - t_start > 58.0:
            t_end = round(t_start + 58.0, 3)
        dur = round(t_end - t_start, 3)
        sh_wav = out_dir / f"short_{sh['index']:02d}_audio.wav"
        fade_out_t = max(0.0, dur - 0.25)
        run_ffmpeg([
            "ffmpeg", "-y", "-ss", f"{t_start:.3f}", "-t", f"{dur:.3f}",
            "-i", str(master_wav),
            "-af", f"afade=t=in:st=0:d=0.12,afade=t=out:st={fade_out_t:.3f}:d=0.25",
            "-ar", str(sr), "-ac", "2", "-sample_fmt", "s16",
            str(sh_wav),
        ])
        sh_meta = dict(sh)
        sh_meta["start"] = round(t_start, 3)
        sh_meta["end"] = round(t_end, 3)
        sh_meta["duration"] = dur
        sh_meta["audio_path"] = str(sh_wav.relative_to(ROOT))
        shorts_out.append(sh_meta)

    timeline = {
        "episode_id": episode["episode_id"],
        "topic_id": episode.get("topic_id", episode["episode_id"]),
        "title": episode["title"],
        "description": episode["description"],
        "tags": episode["tags"],
        "counter_icon": episode.get("counter_icon", "heart"),
        "tts_provider": active_tts_model,
        "fps": cfg["episode"]["fps"],
        "duration": total_sec,
        "chapters": chapters_out,
        "thumbnails": episode["thumbnails"],
        "shorts": shorts_out,
        "scenes": timeline_scenes,
    }
    tl_path = out_dir / "timeline.json"
    with open(tl_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)
    print(f"[Audio] Wrote frame-accurate timeline + {len(shorts_out)} Short audio slices -> {tl_path}")


if __name__ == "__main__":
    main()
