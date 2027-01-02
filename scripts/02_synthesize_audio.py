#!/usr/bin/env python3
"""
Step 2: V4 Expressive Narration (Gemini 3.8 Flash TTS) + Exact Whisper Forced Beat Alignment + Adaptive FNAF Score
- Groups ~90 rapid visual beats into 6 cohesive Acts (~15 beats per Act = ONLY 6 Gemini 3.8 TTS calls total,
  fitting cleanly inside Google AI Studio Free Tier 10 RPD!).
- Uses faster-whisper word-level forced alignment to lock EVERY single 4-5s visual cut and every vertical
  Shorts karaoke caption word to the EXACT millisecond the narrator speaks it — zero drift!
- Places each synthesized Act WAV seamlessly uncut into the master mix (zero mid-syllable clicks/chops!).
- Broadcast loudness mastered to -14 LUFS with adaptive FNAF score + procedural SFX + voice ducking.
"""

import argparse
import asyncio
import difflib
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.request
import wave
from pathlib import Path

import numpy as np
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config" / "studio.config.json"

VOCAL_TAG_RE = re.compile(r"<[^>]+>")
NORM_WORD_RE = re.compile(r"[^a-z0-9']+")


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def strip_vocal_tags(text: str) -> str:
    cleaned = VOCAL_TAG_RE.sub(" ", text)
    return re.sub(r"\s+", " ", cleaned).strip()


def norm_word(w: str) -> str:
    return NORM_WORD_RE.sub("", w.lower())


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
        run_ffmpeg(["ffmpeg", "-y", "-i", str(src), "-ar", "48000", "-ac", "1", "-sample_fmt", "s16", str(dst)])


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def estimate_word_timings(text: str, duration: float, offset: float = 0.0) -> list[dict]:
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
    cursor = offset
    for w, wt in zip(words, weights):
        dur = duration * (wt / total_w)
        out.append({"word": w, "start": round(cursor, 3), "end": round(cursor + dur, 3)})
        cursor += dur
    return out


def find_silence_split(arr: np.ndarray, sr: int, target_sec: float, window_sec: float = 1.6) -> float:
    n = len(arr)
    center = int(target_sec * sr)
    lo = max(int(0.25 * sr), center - int(window_sec * sr))
    hi = min(n - int(0.25 * sr), center + int(window_sec * sr))
    if hi <= lo:
        return max(0.0, min(n / float(sr), target_sec))
    step = int(0.02 * sr)
    win = int(0.06 * sr)
    best_pos = center
    best_score = float("inf")
    for pos in range(lo, hi, step):
        seg = arr[pos : min(n, pos + win)]
        if len(seg) == 0:
            continue
        rms = float(np.sqrt(np.mean(seg * seg)))
        dist_pen = 0.004 * abs(pos - center) / (window_sec * sr)
        score = rms + dist_pen
        if score < best_score:
            best_score = score
            best_pos = pos + win // 2
    return best_pos / float(sr)


# ---------------------------------------------------------------------------
# Whisper Forced Alignment (Locks Every Rapid Beat & Caption Word to Exact Audio!)
# ---------------------------------------------------------------------------
_WHISPER_MODEL = None


def get_whisper_model():
    global _WHISPER_MODEL
    if _WHISPER_MODEL is not None:
        return _WHISPER_MODEL
    try:
        from faster_whisper import WhisperModel
        print("[Align] Loading faster-whisper (base.en, int8 CPU) for exact beat & word sync...")
        _WHISPER_MODEL = WhisperModel("base.en", device="cpu", compute_type="int8")
        return _WHISPER_MODEL
    except Exception as exc:
        print(f"[Align] faster-whisper unavailable ({exc}); using silence-trough fallback.", file=sys.stderr)
        _WHISPER_MODEL = False
        return False


def align_act_beats_with_whisper(act_wav: Path, beat_texts: list[str], act_dur: float) -> list[tuple[float, float, list[dict]]] | None:
    """
    Transcribe an Act WAV with faster-whisper word_timestamps=True, then monotonically align
    every script word in beat_texts to its exact spoken [start, end] timestamp!
    Returns list of (beat_start, beat_end, words_list) relative to Act start (0..act_dur).
    """
    model = get_whisper_model()
    if not model:
        return None
    try:
        # Decode WAV directly via scipy -> 16kHz float32 [-1, 1] numpy array (bypasses PyAV av.open bug!)
        sr_in, pcm = wavfile.read(str(act_wav))
        if np.issubdtype(pcm.dtype, np.integer):
            pcm = pcm.astype(np.float32) / float(max(1, np.iinfo(pcm.dtype).max))
        else:
            pcm = pcm.astype(np.float32)
        if pcm.ndim > 1:
            pcm = pcm.mean(axis=1).astype(np.float32)
        if sr_in != 16000:
            from scipy.signal import resample_poly
            g = math.gcd(sr_in, 16000)
            pcm = resample_poly(pcm, 16000 // g, sr_in // g).astype(np.float32)
        pcm = np.clip(pcm, -1.0, 1.0)
        segments, _ = model.transcribe(pcm, language="en", word_timestamps=True, vad_filter=False)
        asr_words = []
        for seg in segments:
            for w in (seg.words or []):
                nw = norm_word(w.word)
                if nw:
                    asr_words.append({"norm": nw, "start": float(w.start), "end": float(w.end)})
        if len(asr_words) < max(3, len(beat_texts)):
            return None
    except Exception as exc:
        print(f"[Align] Whisper alignment failed ({exc}); using silence fallback.", file=sys.stderr)
        return None

    # Build flat list of expected script words with beat ownership
    script_words = []
    beat_word_spans = []
    for b_idx, txt in enumerate(beat_texts):
        clean = strip_vocal_tags(txt)
        raw_ws = [w for w in clean.split() if w]
        start_i = len(script_words)
        for rw in raw_ws:
            nw = norm_word(rw)
            script_words.append({"raw": rw, "norm": nw or rw.lower(), "beat": b_idx, "start": None, "end": None})
        beat_word_spans.append((start_i, len(script_words)))

    if not script_words:
        return None

    # Monotonic global alignment via SequenceMatcher
    s_seq = [w["norm"] for w in script_words]
    a_seq = [w["norm"] for w in asr_words]
    sm = difflib.SequenceMatcher(None, s_seq, a_seq, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                script_words[i1 + k]["start"] = asr_words[j1 + k]["start"]
                script_words[i1 + k]["end"] = asr_words[j1 + k]["end"]
        elif tag == "replace" and (i2 - i1) == (j2 - j1):
            for k in range(i2 - i1):
                script_words[i1 + k]["start"] = asr_words[j1 + k]["start"]
                script_words[i1 + k]["end"] = asr_words[j1 + k]["end"]

    # Smoothly interpolate any unmatched script words between nearest matched anchors
    n_sw = len(script_words)
    matched = [i for i in range(n_sw) if script_words[i]["start"] is not None]
    if len(matched) < max(2, int(n_sw * 0.25)):
        return None

    # Fill leading unmatched
    first_m = matched[0]
    if first_m > 0:
        t_end = max(0.05, script_words[first_m]["start"])
        step = t_end / first_m
        for i in range(first_m):
            script_words[i]["start"] = i * step
            script_words[i]["end"] = (i + 1) * step

    # Fill interior gaps
    for mi in range(len(matched) - 1):
        i0, i1 = matched[mi], matched[mi + 1]
        if i1 - i0 > 1:
            t0 = script_words[i0]["end"]
            t1 = max(t0 + 0.04, script_words[i1]["start"])
            gap = i1 - i0 - 1
            step = (t1 - t0) / gap
            for k in range(1, gap + 1):
                script_words[i0 + k]["start"] = t0 + (k - 1) * step
                script_words[i0 + k]["end"] = t0 + k * step

    # Fill trailing unmatched
    last_m = matched[-1]
    if last_m < n_sw - 1:
        t0 = script_words[last_m]["end"]
        rem = n_sw - 1 - last_m
        t1 = max(t0 + 0.1 * rem, act_dur)
        step = (t1 - t0) / rem
        for k in range(1, rem + 1):
            script_words[last_m + k]["start"] = t0 + (k - 1) * step
            script_words[last_m + k]["end"] = t0 + k * step

    # Compute exact, gapless beat cut boundaries cleanly at midpoints between beats!
    raw_bounds = []
    for s_i, e_i in beat_word_spans:
        if e_i > s_i:
            raw_bounds.append((script_words[s_i]["start"], script_words[e_i - 1]["end"]))
        else:
            prev_end = raw_bounds[-1][1] if raw_bounds else 0.0
            raw_bounds.append((prev_end, min(act_dur, prev_end + 1.0)))

    results = []
    cut_points = [0.0]
    for bi in range(len(beat_texts) - 1):
        mid = 0.5 * (raw_bounds[bi][1] + raw_bounds[bi + 1][0])
        mid = max(cut_points[-1] + 0.35, min(act_dur - 0.35, mid))
        cut_points.append(mid)
    cut_points.append(act_dur)

    for bi, (s_i, e_i) in enumerate(beat_word_spans):
        b_start = cut_points[bi]
        b_end = cut_points[bi + 1]
        words_out = [
            {
                "word": script_words[k]["raw"],
                "start": round(max(b_start, script_words[k]["start"]), 3),
                "end": round(min(b_end, max(script_words[k]["start"] + 0.04, script_words[k]["end"])), 3),
            }
            for k in range(s_i, e_i)
        ]
        results.append((b_start, b_end, words_out))

    match_pct = int(100 * len(matched) / max(1, n_sw))
    print(f"[Align] Whisper exact sync: {len(beat_texts)} beats locked ({match_pct}% exact word anchor match).")
    return results


# ---------------------------------------------------------------------------
# TTS Providers (Gemini 3.8 Flash TTS v1beta / ElevenLabs / Edge-TTS / Offline Synthetic)
# ---------------------------------------------------------------------------
def synth_gemini_tts_parts(
    client,
    models: list[str],
    exhausted_models: set[str],
    voice_name: str,
    beat_items: list[tuple[str, str]],
    dst_wav: Path,
) -> str:
    from google.genai import types

    parts = []
    for idx, (text, acting_direction) in enumerate(beat_items):
        style = (acting_direction or "energetic engaging YouTube storyteller").strip()[:120]
        spoken = text.strip()
        if idx < len(beat_items) - 1 and not spoken.endswith("<short pause>"):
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
                if (
                    "PerDay" in err_str
                    or "per day" in err_str.lower()
                    or "limit: 0" in err_str
                    or "404" in err_str
                    or "NOT_FOUND" in err_str
                    or delay_val > 120
                ):
                    print(f"[TTS] {model_name} daily quota exhausted or unavailable; switching immediately.", file=sys.stderr)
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
        url, data=payload,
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
    clean = strip_vocal_tags(text)
    word_count = max(1, len(clean.split()))
    dur = max(1.6, word_count * 0.30)
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float32) / sr
    syllables = 0.5 + 0.5 * np.sin(2.0 * np.pi * 4.5 * t)
    sig = (0.14 * np.sin(2.0 * np.pi * 165.0 * t) + 0.06 * np.sin(2.0 * np.pi * 330.0 * t)) * syllables
    fade = min(int(0.08 * sr), n // 4)
    if fade > 0:
        sig[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        sig[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    wavfile.write(str(dst_wav), sr, np.clip(sig * 32767.0, -32768, 32767).astype(np.int16))
    return estimate_word_timings(clean, dur)


def group_caption_cards(words: list[dict], max_words: int = 4) -> list[dict]:
    cards = []
    for i in range(0, len(words), max_words):
        chunk = words[i : i + max_words]
        if not chunk:
            continue
        cards.append({"start": chunk[0]["start"], "end": chunk[-1]["end"], "words": chunk})
    return cards


def synthesize_bgm_and_sfx(scenes: list[dict], total_sec: float, sr: int = 48000) -> np.ndarray:
    n = int(math.ceil(total_sec * sr))
    L = np.zeros(n, dtype=np.float32)
    R = np.zeros(n, dtype=np.float32)

    for idx, sc in enumerate(scenes):
        i0 = max(0, int(sc["start"] * sr))
        i1 = min(n, int(sc["end"] * sr))
        seg_len = i1 - i0
        if seg_len <= 0:
            continue
        t = np.arange(seg_len, dtype=np.float32) / sr
        mood = sc.get("bgm_mood", "suspense")

        fade = min(int(0.25 * sr), seg_len // 4)
        env = np.ones(seg_len, dtype=np.float32)
        if fade > 0:
            env[:fade] = np.linspace(0.0, 1.0, fade, dtype=np.float32)
            env[-fade:] = np.linspace(1.0, 0.0, fade, dtype=np.float32)

        if mood == "speedrun":
            beat = t * (124.0 / 60.0)
            step = np.floor(beat * 2).astype(np.int32) % 8
            notes = np.array([110.0, 110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0], dtype=np.float32)
            phase = np.cumsum(2.0 * np.pi * notes[step] / sr)
            bass = 0.09 * np.tanh(1.8 * np.sin(phase))
            kick_t = beat % 1.0
            kick = 0.10 * np.sin(2.0 * np.pi * (90.0 * np.exp(-kick_t * 16.0)) * kick_t) * np.exp(-kick_t * 10.0)
            sig_l = (bass + kick) * env
            sig_r = (bass * 0.92 + kick) * env
        elif mood == "emotional":
            step = np.floor(t * 3.0).astype(np.int32) % 8
            arp = np.array([440.0, 523.25, 659.25, 523.25, 349.23, 440.0, 523.25, 392.0], dtype=np.float32)
            note_t = (t * 3.0) % 1.0
            bell = 0.075 * np.sin(2.0 * np.pi * arp[step] * t) * np.exp(-note_t * 4.5)
            pad = 0.055 * (np.sin(2.0 * np.pi * 220.0 * t) + 0.6 * np.sin(2.0 * np.pi * 261.63 * t))
            sig_l = (bell + pad) * env
            sig_r = (bell * 0.85 + pad) * env
        elif mood == "victory":
            pad = 0.065 * (
                np.sin(2.0 * np.pi * 261.63 * t)
                + 0.7 * np.sin(2.0 * np.pi * 329.63 * t)
                + 0.6 * np.sin(2.0 * np.pi * 392.00 * t)
                + 0.4 * np.sin(2.0 * np.pi * 523.25 * t)
            )
            sig_l = pad * env
            sig_r = pad * env
        elif mood == "cliffhanger":
            sub = 0.11 * np.sin(2.0 * np.pi * 55.0 * t)
            shimmer = 0.045 * np.sin(2.0 * np.pi * 311.13 * t) * (0.5 + 0.5 * np.sin(2.0 * np.pi * 0.7 * t))
            sig_l = (sub + shimmer) * env
            sig_r = (sub - shimmer * 0.8) * env
        else:
            drone = 0.075 * np.sin(2.0 * np.pi * 65.41 * t) + 0.045 * np.sin(2.0 * np.pi * 98.0 * t)
            pulse = 0.55 + 0.45 * np.sin(2.0 * np.pi * 0.5 * t)
            eerie = 0.025 * np.sin(2.0 * np.pi * 311.13 * t + 0.6 * np.sin(2.0 * np.pi * 0.25 * t))
            sig_l = (drone * pulse + eerie) * env
            sig_r = (drone * pulse - eerie * 0.7) * env

        L[i0:i1] += sig_l
        R[i0:i1] += sig_r

        # Procedural SFX triggers aligned strictly to beat start!
        sfx_list = list(sc.get("sfx") or [])
        if (sc.get("rewind_beat") or sc.get("fx") == "rewind_beat") and "rewind" not in sfx_list:
            sfx_list.append("rewind")
        if (sc.get("six_am_beat") or sc.get("fx") == "six_am_beat") and "six_am" not in sfx_list:
            sfx_list.append("six_am")
        if sc.get("fx") in ("time_freeze", "power_outage") and "power_down" not in sfx_list:
            sfx_list.append("power_down")
        if sc.get("fx") == "blast_doors_slam" and "jumpscare" not in sfx_list:
            sfx_list.append("jumpscare")
        if sc.get("fx") == "music_box_wind" and "music_box" not in sfx_list:
            sfx_list.append("music_box")
        if sc.get("fx") == "pizza_stash" and "pop" not in sfx_list:
            sfx_list.append("pop")
        if sc.get("fx") == "tablet_cam" and "cam_click" not in sfx_list:
            sfx_list.append("cam_click")
        if sc.get("fx") == "watch_insert" and "watch_tick" not in sfx_list:
            sfx_list.append("watch_tick")
        if idx > 0 and sc.get("set") != scenes[idx - 1].get("set") and "whoosh" not in sfx_list:
            sfx_list.append("whoosh")

        for sfx in sfx_list:
            pos = int((sc["start"] + 0.06) * sr)
            if sfx == "rewind":
                dur_s = min(int(1.1 * sr), n - pos)
                if dur_s > 0:
                    rt = np.arange(dur_s, dtype=np.float32) / sr
                    sweep = np.sin(2.0 * np.pi * (180.0 + 1600.0 * (rt ** 2)) * rt) * np.exp(-rt * 1.4)
                    thud = np.sin(2.0 * np.pi * 70.0 * np.exp(-rt * 8.0) * rt) * np.exp(-rt * 6.0)
                    mix = 0.22 * (sweep * 0.6 + thud)
                    L[pos : pos + dur_s] += mix
                    R[pos : pos + dur_s] += mix
            elif sfx == "power_down":
                # Crisp sci-fi time-freeze bass drop + crystal chime
                dur_s = min(int(0.85 * sr), n - pos)
                if dur_s > 0:
                    pt = np.arange(dur_s, dtype=np.float32) / sr
                    drop = 0.20 * np.sin(2.0 * np.pi * (240.0 * np.exp(-pt * 4.5) + 45.0) * pt) * np.exp(-pt * 3.0)
                    chime = 0.10 * np.sin(2.0 * np.pi * 1318.5 * pt) * np.exp(-pt * 7.0)
                    L[pos : pos + dur_s] += drop + chime
                    R[pos : pos + dur_s] += drop + chime * 0.85
            elif sfx == "whoosh":
                # Soft TOI scene-jump air whoosh
                wdur = min(int(0.26 * sr), n - pos)
                if wdur > 0:
                    wt = np.arange(wdur, dtype=np.float32) / sr
                    rng = np.random.default_rng(100 + idx)
                    nz = rng.uniform(-1.0, 1.0, wdur).astype(np.float32)
                    # Simple low-pass smoothing + bell envelope
                    nz = np.convolve(nz, np.ones(18, dtype=np.float32) / 18.0, mode="same")
                    env = np.sin(np.pi * wt / (wdur / sr)) ** 1.6
                    sw = 0.11 * (nz * 0.75 + 0.25 * np.sin(2.0 * np.pi * (220.0 + 360.0 * wt) * wt)) * env
                    L[pos : pos + wdur] += sw
                    R[pos : pos + wdur] += sw * 0.92
            elif sfx == "pop":
                # Playful TOI cartoon pop on comedic reveals/gags
                pdur = min(int(0.11 * sr), n - pos)
                if pdur > 0:
                    pt = np.arange(pdur, dtype=np.float32) / sr
                    pop = 0.16 * np.sin(2.0 * np.pi * (320.0 + 980.0 * pt) * pt) * np.exp(-pt * 28.0)
                    L[pos : pos + pdur] += pop
                    R[pos : pos + pdur] += pop
            elif sfx == "cam_click":
                # Crisp mechanical camera/monitor shutter click
                cdur = min(int(0.16 * sr), n - pos)
                if cdur > 0:
                    ct = np.arange(cdur, dtype=np.float32) / sr
                    rng = np.random.default_rng(77)
                    snap = 0.14 * rng.uniform(-1.0, 1.0, cdur).astype(np.float32) * np.exp(-ct * 48.0)
                    beep = 0.08 * np.sin(2.0 * np.pi * 1760.0 * ct) * np.exp(-ct * 24.0)
                    L[pos : pos + cdur] += snap + beep
                    R[pos : pos + cdur] += snap + beep
            elif sfx == "watch_tick":
                # Crisp TOI stopwatch double-tick
                for ti in range(4):
                    tpos = pos + int(ti * 0.35 * sr)
                    tdur = min(int(0.04 * sr), n - tpos)
                    if tdur > 0:
                        tt = np.arange(tdur, dtype=np.float32) / sr
                        f_t = 2200.0 if ti % 2 == 0 else 1750.0
                        tk = 0.12 * np.sin(2.0 * np.pi * f_t * tt) * np.exp(-tt * 75.0)
                        L[tpos : tpos + tdur] += tk
                        R[tpos : tpos + tdur] += tk
            elif sfx == "six_am":
                chime_notes = [523.25, 659.25, 587.33, 392.0]
                for ci, f0 in enumerate(chime_notes):
                    cpos = pos + int(ci * 0.45 * sr)
                    cdur = min(int(0.75 * sr), n - cpos)
                    if cdur > 0:
                        ct = np.arange(cdur, dtype=np.float32) / sr
                        bell = 0.18 * (np.sin(2.0 * np.pi * f0 * ct) + 0.4 * np.sin(2.0 * np.pi * f0 * 2.0 * ct)) * np.exp(-ct * 3.5)
                        L[cpos : cpos + cdur] += bell
                        R[cpos : cpos + cdur] += bell
            elif sfx == "klaxon":
                kdur = min(int(1.6 * sr), n - pos)
                if kdur > 0:
                    kt = np.arange(kdur, dtype=np.float32) / sr
                    alarm = 0.08 * np.sign(np.sin(2.0 * np.pi * 440.0 * kt)) * (0.5 + 0.5 * np.sin(2.0 * np.pi * 2.2 * kt)) * np.exp(-kt * 0.9)
                    L[pos : pos + kdur] += alarm
                    R[pos : pos + kdur] += alarm
            elif sfx == "music_box":
                mb_notes = [659.25, 783.99, 880.0, 783.99, 659.25, 587.33]
                for ci, f0 in enumerate(mb_notes):
                    cpos = pos + int(ci * 0.36 * sr)
                    cdur = min(int(0.55 * sr), n - cpos)
                    if cdur > 0:
                        ct = np.arange(cdur, dtype=np.float32) / sr
                        note = 0.12 * np.sin(2.0 * np.pi * f0 * ct) * np.exp(-ct * 5.2)
                        L[cpos : cpos + cdur] += note
                        R[cpos : cpos + cdur] += note * 0.85
            elif sfx == "jumpscare":
                jdur = min(int(0.55 * sr), n - pos)
                if jdur > 0:
                    jt = np.arange(jdur, dtype=np.float32) / sr
                    rng = np.random.default_rng(42)
                    noise = rng.uniform(-1.0, 1.0, jdur).astype(np.float32)
                    hit = 0.17 * (np.sin(2.0 * np.pi * 880.0 * jt) * 0.5 + noise * 0.5) * np.exp(-jt * 5.0)
                    L[pos : pos + jdur] += hit
                    R[pos : pos + jdur] += hit

    return np.stack([L, R], axis=1)


def format_timestamp(sec: float) -> str:
    m = int(sec // 60)
    s = int(sec % 60)
    return f"{m:02d}:{s:02d}"


def main():
    parser = argparse.ArgumentParser(description="Synthesize Gemini 3.8 Flash TTS narration + Whisper exact beat alignment.")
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
    edge_voice = cfg["audio"].get("edge_tts_fallback_voice", "en-US-AndrewMultilingualNeural")
    eleven_voice = os.environ.get("ELEVENLABS_VOICE_ID", "pNInz6obpgDQGcFmaJgB")

    if provider == "gemini":
        from google import genai
        from google.genai import types
        gemini_client = genai.Client(
            api_key=os.environ["GEMINI_API_KEY"].strip(),
            http_options=types.HttpOptions(api_version="v1beta"),
        )

    timeline_scenes = []
    voice_segments = []
    cursor = 0.25
    exhausted_models: set[str] = set()
    active_tts_model = provider

    if provider == "gemini":
        all_beats = episode["scenes"]
        # Always batch into <= 6 Gemini TTS API requests so an entire 90-beat episode fits inside Free Tier 10 RPD!
        num_acts = min(6, max(1, math.ceil(len(all_beats) / 15)))
        batch_size = math.ceil(len(all_beats) / num_acts)

        for b_start in range(0, len(all_beats), batch_size):
            batch = all_beats[b_start : b_start + batch_size]
            act_num = (b_start // batch_size) + 1
            total_acts = math.ceil(len(all_beats) / batch_size)

            beat_texts = []
            beat_items = []
            for sc in batch:
                txt = " ".join(ln["text"].strip() for ln in sc["lines"] if ln.get("text"))
                direction = "; ".join(dict.fromkeys(ln.get("acting_direction", "expressive storyteller") for ln in sc["lines"]))
                beat_texts.append(txt)
                beat_items.append((txt, direction))

            key_raw = f"gemini_v4_act|{gemini_voice}|" + "|".join(f"{t}::{d}" for t, d in beat_items)
            h = hashlib.sha1(key_raw.encode("utf-8")).hexdigest()[:16]
            act_wav = cache_dir / f"act_{h}.wav"

            batch_ok = False
            if act_wav.exists():
                batch_ok = True
                print(f"[Audio] Act {act_num}/{total_acts} loaded from cache.")
            else:
                try:
                    used_model = synth_gemini_tts_parts(
                        gemini_client, gemini_models, exhausted_models, gemini_voice, beat_items, act_wav
                    )
                    active_tts_model = used_model
                    batch_ok = True
                    print(f"[Audio] Synthesized Act {act_num}/{total_acts} ({len(batch)} rapid beats) with {used_model} ({wav_duration(act_wav):.1f}s)")
                except Exception as exc:
                    print(f"[TTS] Act {act_num}/{total_acts} Gemini batch failed ({exc}); falling back per beat.", file=sys.stderr)

            if batch_ok:
                act_dur = wav_duration(act_wav)
                act_offset = cursor
                # Place the UNCUT, SEAMLESS Act WAV directly into the master voice track!
                voice_segments.append((act_offset, act_wav))

                aligned = align_act_beats_with_whisper(act_wav, beat_texts, act_dur)
                if aligned is None:
                    # Fallback: silence-trough snapping on proportional text lengths
                    rate, data = wavfile.read(str(act_wav))
                    if data.ndim > 1:
                        data = data.mean(axis=1)
                    arr = data.astype(np.float32) / 32768.0
                    weights = [max(1, len(strip_vocal_tags(t))) for t in beat_texts]
                    total_w = float(sum(weights))
                    cuts = [0.0]
                    cum = 0.0
                    for wi in range(len(batch) - 1):
                        cum += weights[wi]
                        t_est = act_dur * (cum / total_w)
                        sp = find_silence_split(arr, rate, t_est, window_sec=1.5)
                        sp = max(cuts[-1] + 0.4, min(act_dur - 0.4, sp))
                        cuts.append(sp)
                    cuts.append(act_dur)
                    aligned = []
                    for bi in range(len(batch)):
                        bs, be = cuts[bi], cuts[bi + 1]
                        aligned.append((bs, be, estimate_word_timings(beat_texts[bi], be - bs, offset=bs)))

                for bi, sc in enumerate(batch):
                    b_s, b_e, rel_words = aligned[bi]
                    abs_s = round(act_offset + b_s, 3)
                    abs_e = round(act_offset + b_e, 3)
                    sc_words = [
                        {"word": w["word"], "start": round(act_offset + w["start"], 3), "end": round(act_offset + w["end"], 3)}
                        for w in rel_words
                    ]
                    sc_out = dict(sc)
                    sc_out["index"] = b_start + bi
                    sc_out["start"] = abs_s
                    sc_out["end"] = abs_e
                    sc_out["duration"] = round(max(0.2, abs_e - abs_s), 3)
                    sc_out["captions"] = group_caption_cards(sc_words, max_words=4)
                    timeline_scenes.append(sc_out)

                cursor = round(act_offset + act_dur + 0.22, 3)
                continue

            # Fallback per beat if all Gemini models were unavailable for this Act
            for bi, sc in enumerate(batch):
                sc_start = cursor
                txt = beat_texts[bi]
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
                sc_end = round(cursor + dur + 0.14, 3)
                cursor = sc_end
                sc_out = dict(sc)
                sc_out["index"] = b_start + bi
                sc_out["start"] = round(sc_start, 3)
                sc_out["end"] = sc_end
                sc_out["duration"] = round(sc_end - sc_start, 3)
                sc_out["captions"] = group_caption_cards(sc_words, max_words=4)
                timeline_scenes.append(sc_out)
    else:
        for s_idx, sc in enumerate(episode["scenes"]):
            sc_start = cursor
            sc_words = []
            for l_idx, ln in enumerate(sc["lines"]):
                text = ln["text"]
                direction = ln.get("acting_direction", "expressive storyteller")
                pause = float(ln.get("pause", 0.14))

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
                        print(f"[TTS] Provider '{provider}' failed on {sc['id']}:{l_idx} ({exc}); using synthetic.", file=sys.stderr)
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

            sc_end = round(max(sc_start + 1.2, cursor), 3)
            cursor = sc_end
            sc_out = dict(sc)
            sc_out["index"] = s_idx
            sc_out["start"] = round(sc_start, 3)
            sc_out["end"] = sc_end
            sc_out["duration"] = round(sc_end - sc_start, 3)
            sc_out["captions"] = group_caption_cards(sc_words, max_words=4)
            timeline_scenes.append(sc_out)

    total_sec = round(cursor + 0.5, 3)
    # Strictly seal all beat boundaries (0.0 -> total_sec) so zero chapter gaps can ever flash!
    if timeline_scenes:
        timeline_scenes[0]["start"] = 0.0
        for ti in range(len(timeline_scenes) - 1):
            nxt_s = timeline_scenes[ti + 1]["start"]
            timeline_scenes[ti]["end"] = nxt_s
            timeline_scenes[ti]["duration"] = round(max(0.1, nxt_s - timeline_scenes[ti]["start"]), 3)
        timeline_scenes[-1]["end"] = total_sec
        timeline_scenes[-1]["duration"] = round(max(0.1, total_sec - timeline_scenes[-1]["start"]), 3)

    avg_beat = total_sec / max(1, len(timeline_scenes))
    print(f"[Audio] Assembled runtime: {total_sec:.2f}s ({total_sec/60:.2f} min) across {len(timeline_scenes)} rapid beats (avg {avg_beat:.2f}s/cut!).", flush=True)

    # Assemble voice track into 48 kHz buffer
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

    # Adaptive FNAF BGM + SFX with smooth sidechain voice ducking
    bgm_stereo = synthesize_bgm_and_sfx(timeline_scenes, total_sec, sr=sr)
    hop = 480
    abs_vo = np.abs(vo)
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

    # Resolve YouTube chapters + slice 3 vertical Shorts audio tracks (capped <= 58s)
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
    print(f"[Audio] Wrote Whisper-synced timeline + {len(shorts_out)} Short slices -> {tl_path}")


if __name__ == "__main__":
    main()
