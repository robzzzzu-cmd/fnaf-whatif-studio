#!/usr/bin/env python3
"""
Step 1: V4 Fast-Paced TOI-Histoire Episode Director (3-Act Rapid Beat Generator)
Generates ~90 rapid visual beats (~4-5.5 seconds EACH across an 8.5-minute episode)
so every single spoken sentence has its own dedicated camera cut, pose, mood, prop,
animatronic zone/action, and visual FX — eliminating slow static shots and narration mismatches!

Uses a compact 4-call architecture (1 Outline + 3 Acts x 30 beats) so JSON NEVER truncates
even on fast Free-Tier Gemini models (gemini-3.8-flash / gemini-3.5-flash).
"""

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config" / "studio.config.json"
TOPICS_PATH = ROOT / "config" / "topics.json"

VALID_SETS = {
    "office", "hallway_corridor", "dining", "parts_service",
    "prize_corner", "vent_shaft", "sunrise_exit", "bus_stop",
}
VALID_CAMERAS = {
    "wide_establish", "over_shoulder", "low_monster", "side_sprint",
    "closeup_face", "closeup_monster", "two_shot_standoff", "vent_peek",
    "kneel_focus", "ceiling_look_up", "dutch_panic", "busstop_reveal",
}
VALID_POSES = {
    "stand_idle", "sit_chair", "sit_mask", "sprint_profile", "walk_profile",
    "kneel_repair", "panic_dodge", "point_smug", "peek_corner", "celebrate_arms_up",
}
VALID_MOODS = {"cool", "smug", "nervous", "panic", "determined", "shocked", "happy"}
VALID_HOLDING = {
    "none", "flashlight", "coffee", "tablet", "screwdriver", "watch", "battery",
    "pizza_box", "wrench", "duct_tape", "keycard", "crowbar", "freddy_mask_hand",
}
VALID_ANIMATRONICS = {
    "puppet", "foxy", "withered_bonnie", "toy_bonnie", "balloon_boy",
    "toy_chica", "mangle", "withered_freddy", "golden_freddy",
}
VALID_ZONES = {
    "auto", "hall_far", "hall_door", "behind_desk_left", "behind_desk_right",
    "left_vent", "right_vent", "office_front_right", "slumped_floor", "ceiling",
}
VALID_ACTIONS = {"lurk", "stalk", "lunge", "frozen", "slumped", "peek_vent", "friendly"}
VALID_FX = {
    "none", "time_freeze", "speed_lines", "red_alert",
    "flashlight_flicker", "rewind_beat", "six_am_beat", "its_me",
    "tablet_cam", "watch_insert", "blast_doors_slam", "music_box_wind",
    "power_outage", "pizza_stash",
}
VALID_BGM = {"suspense", "speedrun", "emotional", "victory", "cliffhanger"}
VALID_SFX = {"music_box", "rewind", "klaxon", "six_am", "jumpscare", "footsteps", "power_down", "whoosh", "pop", "cam_click"}
VALID_ICONS = {"heart", "bolt", "clock", "calendar", "coin"}


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def pick_topic(topics_data: dict, topic_override: str | None, topic_id: str | None) -> dict:
    if topic_override:
        slug = re.sub(r"[^a-z0-9]+", "_", topic_override.lower()).strip("_")[:40]
        return {
            "id": f"custom_{slug}",
            "title_seed": topic_override.strip(),
            "counter_label": "LIVES",
            "counter_icon": "heart",
            "counter_start": 100,
            "premise": topic_override.strip(),
            "status": "custom",
        }
    queue = topics_data.get("queue", [])
    if topic_id:
        for item in queue:
            if item.get("id") == topic_id:
                return item
        raise SystemExit(f"[ERROR] Topic ID '{topic_id}' not found in config/topics.json")
    for item in queue:
        if item.get("status", "pending") == "pending":
            return item
    first = dict(queue[0])
    first["id"] = f"{first['id']}_remix"
    return first


def call_gemini_json(client, models: list[str], prompt: str, label: str) -> tuple[dict, str]:
    from google.genai import types

    last_err = None
    for model_name in models:
        for attempt in range(3):
            print(f"[Director:{label}] Calling {model_name} (attempt {attempt + 1}/3)...", flush=True)
            try:
                cfg_kwargs = dict(
                    response_mime_type="application/json",
                    temperature=0.82,
                    max_output_tokens=20480,
                )
                try:
                    cfg_kwargs["thinking_config"] = types.ThinkingConfig(thinking_budget=0)
                except Exception:
                    pass
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(**cfg_kwargs),
                )
                raw = (resp.text or "").strip()
                if raw.startswith("```"):
                    raw = re.sub(r"^```(?:json)?\s*", "", raw)
                    raw = re.sub(r"\s*```$", "", raw)
                parsed = json.loads(raw)
                return parsed, model_name
            except Exception as exc:
                err_str = str(exc)
                last_err = exc
                if "thinking" in err_str.lower() and attempt == 0:
                    try:
                        resp = client.models.generate_content(
                            model=model_name,
                            contents=prompt,
                            config=types.GenerateContentConfig(
                                response_mime_type="application/json",
                                temperature=0.82,
                                max_output_tokens=20480,
                            ),
                        )
                        raw = (resp.text or "").strip()
                        if raw.startswith("```"):
                            raw = re.sub(r"^```(?:json)?\s*", "", raw)
                            raw = re.sub(r"\s*```$", "", raw)
                        return json.loads(raw), model_name
                    except Exception as exc2:
                        last_err = exc2
                        err_str = str(exc2)
                if ("503" in err_str or "UNAVAILABLE" in err_str or "overloaded" in err_str.lower()) and attempt < 2:
                    wait_s = 8 * (attempt + 1)
                    print(f"[Director:{label}] {model_name} busy (503); retrying in {wait_s}s...", file=sys.stderr, flush=True)
                    time.sleep(wait_s)
                    continue
                if "limit: 0" in err_str or "404" in err_str or "NOT_FOUND" in err_str:
                    print(f"[Director:{label}] {model_name} unavailable on key tier; skipping.", file=sys.stderr, flush=True)
                    break
                print(f"[Director:{label}] Warning: {model_name} failed ({exc}); trying fallback...", file=sys.stderr, flush=True)
                break
    raise RuntimeError(f"All Gemini models failed for {label}. Last error: {last_err}")


def build_outline_prompt(topic: dict) -> str:
    return f"""You are the creative director for a viral animated YouTube channel combining TOI Histoire pacing/humor with FNAF "What If" stories.

Create the Master Episode Blueprint and 3 viral TOI-Histoire-style thumbnail concepts for:
- Title Seed: {topic['title_seed']}
- Premise: {topic['premise']}
- Counter Icon: {topic.get('counter_icon', 'heart')}
- Starting Counter: {topic.get('counter_start', 100)}

THUMBNAIL RULES (CRITICAL — TOI HISTOIRE FORMULA):
- `top_text`: MAX 2-3 SHORT PUNCHY WORDS (<= 13 chars total! e.g. "HE MOVED?!", "TOO SLOW!", "1 LIFE LEFT!", "FREEZE!", "NOT AGAIN!"). NEVER repeat the video title!
- `speech_bubble`: MAX 2-3 words spoken in a comic bubble (<= 13 chars! e.g. "IT'S ME...", "WAIT WHAT?!", "NOPE.", "NICE TRY!").
- `monster`: pick the most iconic FNAF antagonist for that thumbnail from {sorted(VALID_ANIMATRONICS)}.

RETURN STRICT JSON ONLY:
{{
  "title": "High-CTR YouTube Title (<= 68 chars)",
  "description": "Engaging 2-paragraph YouTube description (chapters auto-appended).",
  "tags": ["12-15 relevant FNAF What If tags"],
  "counter_icon": "{topic.get('counter_icon', 'heart')}",
  "thumbnails": [
    {{"variant": 1, "top_text": "HE MOVED?!", "speech_bubble": "IT'S ME...", "monster": "foxy"}},
    {{"variant": 2, "top_text": "TOO SLOW!", "speech_bubble": "WAIT WHAT?!", "monster": "withered_bonnie"}},
    {{"variant": 3, "top_text": "1 LIFE LEFT!", "speech_bubble": "GAME OVER.", "monster": "golden_freddy"}}
  ],
  "acts": [
    {{
      "act_num": 1,
      "chapter_title": "Night 1-2: Breaking the Rules",
      "summary": "Detailed 4-sentence story plan for Act 1 (30 rapid beats: immediate 3-second action hook, hilarious early fails/tests, discovering how to abuse the power in the Office, Vents, and Hallway)."
    }},
    {{
      "act_num": 2,
      "chapter_title": "Night 3-4: Exploring the Pizzeria",
      "summary": "Detailed 4-sentence story plan for Act 2 (30 rapid beats: leaving the office into Dining, Vent Shaft, Parts & Service, and an emotional twist fixing The Puppet's music box in Prize Corner)."
    }},
    {{
      "act_num": 3,
      "chapter_title": "Night 5-6: Final Stand & Sunrise Twist",
      "summary": "Detailed 4-sentence story plan for Act 3 (30 rapid beats: brutal Night 5-6 escalation, final boss showdown against Golden Freddy, 6:00 AM Sunrise Exit, and a chilling Bus Stop cliffhanger)."
    }}
  ]
}}
"""


def build_act_prompt(topic: dict, outline: dict, act: dict, act_idx: int, beats_per_act: int) -> str:
    prev_note = f"This continues directly after Act {act_idx}." if act_idx > 0 else "START IN MEDIA RES on Beat 1 with an explosive 3-second visual hook!"
    return f"""You are writing and directing **Act {act['act_num']} of 3** for the viral FNAF "What If" animation: "{outline['title']}".
Premise: {topic['premise']}
Act {act['act_num']} Story Plan ({act['chapter_title']}): {act['summary']}
{prev_note}

PACING & VISUAL-SYNC RULES (FOLLOW STRICTLY!):
1. Generate EXACTLY **{beats_per_act} rapid visual beats** (`beats` array, length {beats_per_act}).
2. EACH beat = **1 short, punchy narration sentence (12–20 words, ~4–5.5 seconds spoken!)** with its OWN dedicated camera shot! NEVER write long paragraphs inside a single beat.
3. **NEVER repeat the same `camera` value on two consecutive beats!** Cut smoothly like TOI Histoire (e.g., wide_establish -> closeup_face -> vent_peek -> low_monster -> dutch_panic -> two_shot_standoff).
4. **100% EXACT VISUAL-TO-NARRATION MATCHING:**
   - If the text mentions a vent -> use `zone: "left_vent"` or `"right_vent"` + `camera: "vent_peek"` (or `set: "vent_shaft"`).
   - If the text mentions freezing/stopping time -> set `fx: "time_freeze"`, `hero_holding: "watch"`, and `action: "frozen"` on frozen animatronics!
   - If the text mentions putting on the Freddy mask -> set `hero_mask: true, hero_pose: "sit_mask"`. NEVER set `hero_mask: true` on beats where the guard is NOT wearing the mask!
   - If the text mentions running/chasing/sprinting -> `hero_pose: "sprint_profile"`, `camera: "side_sprint"`, `fx: "speed_lines"`.
   - If the text mentions sneaking/peeking -> `hero_pose: "peek_corner"`, `hero_holding: "flashlight"`.
   - If the text mentions repairing/screwdriver/fixing gears -> `hero_pose: "kneel_repair"`, `camera: "kneel_focus"`, `hero_holding: "screwdriver"`.
   - If the text mentions Mangle on the ceiling -> `zone: "ceiling"`, `camera: "ceiling_look_up"`.
   - If the text mentions Golden Freddy slumped in the office -> `zone: "slumped_floor"`, `action: "slumped"`.
   - If the text mentions checking cameras / security monitor / CAM 11 -> set `fx: "tablet_cam"`, `hero_holding: "tablet"`, `sfx: ["cam_click"]`.
   - If the text mentions checking your watch / countdown ticking -> set `fx: "watch_insert"`, `hero_holding: "watch"`.
   - If doors slam shut / weld / lock you inside -> set `set: "hallway_corridor"`, `fx: "blast_doors_slam"` (NEVER use `sunrise_exit`!).
   - If power drops / auxiliary power / blackout -> set `fx: "power_outage"`.
   - If winding the Prize Corner music box -> set `fx: "music_box_wind"`.
   - If raiding/carrying pizza boxes -> set `hero_holding: "pizza_box"` (or `fx: "pizza_stash"`).
   - ONLY use `set: "sunrise_exit"` in the final 10% of Act 3 when escaping into 6:00 AM sunlight, and ONLY use `set: "bus_stop"` for the final cliffhanger beats of Act 3!
   - If the story jumps forward in time (e.g., Day 1 -> Day 14 -> Day 50, or Night 1 -> Night 3) -> set `"time_badge": "DAY 14"` (short 2-word pill, ONLY on the first beat of that time jump; omit or null otherwise).
   - If the text mentions losing a life & rewinding -> make a short beat with `fx: "rewind_beat"`.
   - If the text mentions 6:00 AM bells -> make a short beat with `fx: "six_am_beat"`.
   - Only include animatronics that are ACTUALLY present/mentioned in that exact beat!
5. **TOI HISTOIRE VOICE & COMEDY:** Mix snappy 2nd-person micro-actions ("You freeze. Foxy slides past your desk.") with quick, funny spoken quips and visual gags ("Yeah... definitely not in the employee handbook."). Use `sfx: ["pop"]` on punchy comedic gags!
6. Write `acting_direction` concisely (3–6 words, e.g. "breathless terrified whisper", "cocky fast comedic brag", "urgent chase hype", "soft emotional wonder") for Gemini 3.8 Flash TTS `speech_metadata.style`. You may use `<short pause>`, `<laugh>`, or `<sigh>` sparingly (at most 1 per 5 beats).

STRICT ALLOWED VALUES:
- `set`: {sorted(VALID_SETS)}
- `camera`: {sorted(VALID_CAMERAS)}
- `hero_pose`: {sorted(VALID_POSES)}
- `hero_mood`: {sorted(VALID_MOODS)}
- `hero_holding`: {sorted(VALID_HOLDING)}
- `animatronics`: 0-2 objects: `{{"name": <one of {sorted(VALID_ANIMATRONICS)}>, "zone": <one of {sorted(VALID_ZONES)}>, "action": <one of {sorted(VALID_ACTIONS)}>}}`
- `fx`: {sorted(VALID_FX)}
- `bgm_mood`: {sorted(VALID_BGM)}
- `sfx`: 0-1 item from {sorted(VALID_SFX)}

RETURN STRICT JSON ONLY:
{{
  "beats": [
    {{
      "set": "office",
      "camera": "closeup_face",
      "night": "NIGHT 1",
      "clock": "12:05 AM",
      "time_badge": "DAY 1",
      "counter_start": {topic.get('counter_start', 100)},
      "counter_end": {topic.get('counter_start', 100)},
      "show_counter": true,
      "hero_pose": "panic_dodge",
      "hero_mood": "panic",
      "hero_mask": false,
      "hero_holding": "flashlight",
      "animatronics": [{{"name": "foxy", "zone": "hall_door", "action": "lunge"}}],
      "sticky_notes": false,
      "fx": "speed_lines",
      "bgm_mood": "suspense",
      "sfx": ["jumpscare"],
      "text": "Spoken single-beat line (12-20 crisp words).",
      "acting_direction": "fast breathless horror hook"
    }}
  ]
}}
"""


def sanitize_beat(sc: dict, idx: int, default_icon: str, default_counter: int, prev_cam: str) -> dict:
    set_name = sc.get("set", "office")
    if set_name not in VALID_SETS:
        set_name = "office"
    cam = sc.get("camera", "wide_establish")
    if cam not in VALID_CAMERAS:
        cam = "wide_establish"
    # Guarantee camera variety if LLM accidentally repeated identical angle twice
    if cam == prev_cam:
        alts = ["over_shoulder", "closeup_face", "two_shot_standoff", "low_monster", "wide_establish"]
        cam = alts[idx % len(alts)]

    raw_pose = sc.get("hero_pose", "stand_idle")
    if raw_pose == "stand":
        raw_pose = "stand_idle"
    elif raw_pose == "sit_mask_coffee":
        raw_pose = "sit_mask" if sc.get("hero_mask") else "sit_chair"
    pose = raw_pose if raw_pose in VALID_POSES else "stand_idle"

    mood = sc.get("hero_mood", "cool")
    if mood not in VALID_MOODS:
        mood = "cool"
    holding = sc.get("hero_holding", "none")
    if holding not in VALID_HOLDING:
        holding = "none"
    fx = sc.get("fx", "none")
    if fx not in VALID_FX:
        fx = "none"
    if sc.get("rewind_beat"):
        fx = "rewind_beat"
    elif sc.get("six_am_beat"):
        fx = "six_am_beat"
    elif sc.get("its_me"):
        fx = "its_me"

    bgm = sc.get("bgm_mood", "suspense")
    if bgm not in VALID_BGM:
        bgm = "suspense"
    sfx = [s for s in (sc.get("sfx") or []) if s in VALID_SFX][:2]

    # Normalize animatronics array (accepts structured objects OR legacy strings)
    clean_anims = []
    for a in (sc.get("animatronics") or [])[:3]:
        if isinstance(a, str) and a in VALID_ANIMATRONICS:
            clean_anims.append({"name": a, "zone": "auto", "action": "frozen" if fx == "time_freeze" else "stalk"})
        elif isinstance(a, dict) and a.get("name") in VALID_ANIMATRONICS:
            z = a.get("zone", "auto")
            act = a.get("action", "stalk")
            clean_anims.append({
                "name": a["name"],
                "zone": z if z in VALID_ZONES else "auto",
                "action": act if act in VALID_ACTIONS else "stalk",
            })

    # Normalize spoken line(s)
    if sc.get("text"):
        lines = [{
            "text": str(sc["text"]).strip(),
            "acting_direction": str(sc.get("acting_direction", "expressive YouTube storyteller")).strip()[:100],
            "pause": 0.14,
        }]
    else:
        raw_lines = sc.get("lines") or []
        lines = []
        for ln in raw_lines:
            if isinstance(ln, dict) and str(ln.get("text", "")).strip():
                lines.append({
                    "text": str(ln["text"]).strip(),
                    "acting_direction": str(ln.get("acting_direction", "expressive storyteller")).strip()[:100],
                    "pause": 0.14,
                })
            elif isinstance(ln, str) and ln.strip():
                lines.append({"text": ln.strip(), "acting_direction": "expressive storyteller", "pause": 0.14})
        if not lines:
            lines = [{"text": "The hallway falls dead silent.", "acting_direction": "tense whisper", "pause": 0.15}]

    c0 = int(sc.get("counter_start", default_counter))
    c1 = int(sc.get("counter_end", c0))
    return {
        "id": f"b{idx + 1:03d}",
        "set": set_name,
        "camera": cam,
        "night": str(sc.get("night", "NIGHT 1"))[:14],
        "clock": str(sc.get("clock", "12:00 AM"))[:12],
        "time_badge": (str(sc["time_badge"]).strip()[:18] if sc.get("time_badge") else None),
        "counter_icon": default_icon,
        "counter_start": c0,
        "counter_end": c1,
        "show_counter": bool(sc.get("show_counter", True)),
        "hero_pose": pose,
        "hero_mood": mood,
        "hero_mask": bool(sc.get("hero_mask", False)) or pose == "sit_mask",
        "hero_holding": holding,
        "animatronics": clean_anims,
        "sticky_notes": bool(sc.get("sticky_notes", False)),
        "red_alert": fx == "red_alert" or bool(sc.get("red_alert", False)),
        "rewind_beat": fx == "rewind_beat",
        "six_am_beat": fx == "six_am_beat",
        "its_me": fx == "its_me",
        "fx": fx,
        "bgm_mood": bgm,
        "sfx": sfx,
        "lines": lines,
    }


def sanitize_episode(data: dict, topic: dict, cfg: dict) -> dict:
    default_icon = data.get("counter_icon", topic.get("counter_icon", "heart"))
    if default_icon not in VALID_ICONS:
        default_icon = "heart"
    default_counter = int(topic.get("counter_start", 100))

    raw_scenes = data.get("scenes") or []
    if not raw_scenes:
        raise ValueError("Episode contains zero scenes/beats!")

    clean_scenes = []
    prev_cam = ""
    for idx, sc in enumerate(raw_scenes):
        b = sanitize_beat(sc, idx, default_icon, default_counter, prev_cam)
        prev_cam = b["camera"]
        clean_scenes.append(b)

    n = len(clean_scenes)

    # Validate 3 TOI-Histoire comic thumbnails (short <= 14 char top_text + speech_bubble + monster)
    raw_thumbs = data.get("thumbnails") or []
    fallback_thumbs = [
        {"variant": 1, "top_text": "NOT AGAIN!", "speech_bubble": "IT'S ME...", "monster": "foxy"},
        {"variant": 2, "top_text": "TOO SLOW!", "speech_bubble": "WAIT WHAT?!", "monster": "withered_bonnie"},
        {"variant": 3, "top_text": "1 LIFE LEFT!", "speech_bubble": "GAME OVER.", "monster": "golden_freddy"},
    ]
    clean_thumbs = []
    for i in range(3):
        src = raw_thumbs[i] if i < len(raw_thumbs) and isinstance(raw_thumbs[i], dict) else fallback_thumbs[i]
        mon = src.get("monster", fallback_thumbs[i]["monster"])
        if mon not in VALID_ANIMATRONICS:
            mon = fallback_thumbs[i]["monster"]
        top_t = str(src.get("top_text", fallback_thumbs[i]["top_text"])).strip()[:16]
        bub_t = str(src.get("speech_bubble", src.get("bottom_text", fallback_thumbs[i]["speech_bubble"]))).strip()[:16]
        clean_thumbs.append({"variant": i + 1, "top_text": top_t, "speech_bubble": bub_t, "bottom_text": bub_t, "monster": mon})

    # Chapters
    raw_ch = data.get("chapters") or []
    clean_ch = []
    for ch in raw_ch:
        if isinstance(ch, dict):
            sidx = max(0, min(n - 1, int(ch.get("scene_idx", 0))))
            clean_ch.append({"scene_idx": sidx, "title": str(ch.get("title", "Chapter"))[:60]})
    if not clean_ch or clean_ch[0]["scene_idx"] != 0:
        clean_ch.insert(0, {"scene_idx": 0, "title": "The Night Shift Begins"})

    # 3 Vertical Shorts (~8-10 rapid beats = ~40-50 seconds each!)
    target_shorts = cfg["episode"].get("shorts_count", 3)
    raw_shorts = data.get("shorts") or []
    clean_shorts = []
    span = max(1, min(9, n // 4))
    default_starts = [0, min(n - 1, n // 3), min(n - 1, (2 * n) // 3)]
    for i in range(target_shorts):
        sh = raw_shorts[i] if i < len(raw_shorts) and isinstance(raw_shorts[i], dict) else {}
        s0 = max(0, min(n - 1, int(sh.get("start_scene_idx", default_starts[i % len(default_starts)]))))
        s1 = max(s0, min(n - 1, int(sh.get("end_scene_idx", min(n - 1, s0 + span)))))
        clean_shorts.append({
            "index": i + 1,
            "title": str(sh.get("title", f"{data.get('title', topic['title_seed'])} (Part {i + 1}) #Shorts"))[:95],
            "banner_text": str(sh.get("banner_text", clean_thumbs[i % 3]["top_text"]))[:22],
            "description": str(sh.get("description", "Watch the full FNAF What If episode on our channel! #Shorts #FNAF")),
            "start_scene_idx": s0,
            "end_scene_idx": s1,
        })

    return {
        "episode_id": data.get("episode_id") or topic["id"],
        "topic_id": topic["id"],
        "title": (data.get("title") or topic["title_seed"])[:95],
        "description": data.get("description") or topic["premise"],
        "tags": list(dict.fromkeys((data.get("tags") or []) + cfg["youtube"]["default_tags"]))[:25],
        "counter_icon": default_icon,
        "generator_model": data.get("generator_model", "dry-run"),
        "thumbnails": clean_thumbs,
        "chapters": clean_ch,
        "shorts": clean_shorts,
        "scenes": clean_scenes,
    }


def build_dry_run_episode(topic: dict, cfg: dict) -> dict:
    """Fast 8-beat offline demo exercising all major V4 poses, sets, FX, and TOI thumbnails."""
    sample = {
        "episode_id": f"{topic['id']}_dryrun",
        "title": topic["title_seed"],
        "description": f"{topic['premise']}\n\nMade with FNAF What If Studio (V4 Rapid-Beat TOI Engine).",
        "tags": cfg["youtube"]["default_tags"],
        "counter_icon": topic.get("counter_icon", "clock"),
        "thumbnails": [
            {"variant": 1, "top_text": "HE MOVED?!", "speech_bubble": "IT'S ME...", "monster": "golden_freddy"},
            {"variant": 2, "top_text": "FREEZE!", "speech_bubble": "TOO SLOW!", "monster": "foxy"},
            {"variant": 3, "top_text": "5 SECONDS!", "speech_bubble": "NOPE.", "monster": "withered_bonnie"},
        ],
        "chapters": [
            {"scene_idx": 0, "title": "Night 1: Five Seconds"},
            {"scene_idx": 4, "title": "The Prize Corner Secret"},
        ],
        "scenes": [
            {
                "set": "office", "camera": "two_shot_standoff", "night": "NIGHT 1", "clock": "12:04 AM",
                "counter_start": 5, "counter_end": 5, "hero_pose": "panic_dodge", "hero_mood": "panic",
                "hero_mask": False, "hero_holding": "watch", "sticky_notes": True,
                "animatronics": [{"name": "foxy", "zone": "hall_door", "action": "lunge"}],
                "fx": "speed_lines", "bgm_mood": "suspense", "sfx": ["jumpscare"],
                "text": "Withered Foxy launches straight down the main hallway, steel hook inches from my nose!",
                "acting_direction": "fast breathless horror hook",
            },
            {
                "set": "office", "camera": "closeup_face", "night": "NIGHT 1", "clock": "12:04 AM",
                "counter_start": 5, "counter_end": 4, "hero_pose": "point_smug", "hero_mood": "smug",
                "hero_mask": False, "hero_holding": "watch", "sticky_notes": True,
                "animatronics": [{"name": "foxy", "zone": "hall_door", "action": "frozen"}],
                "fx": "time_freeze", "bgm_mood": "speedrun", "sfx": [],
                "text": "Click! I slam my security watch and freeze the entire pizzeria solid for five seconds.",
                "acting_direction": "confident smug comedic triumph",
            },
            {
                "set": "office", "camera": "vent_peek", "night": "NIGHT 1", "clock": "02:15 AM",
                "counter_start": 5, "counter_end": 5, "hero_pose": "stand_idle", "hero_mood": "nervous",
                "hero_mask": False, "hero_holding": "flashlight", "sticky_notes": True,
                "animatronics": [{"name": "balloon_boy", "zone": "left_vent", "action": "peek_vent"}],
                "fx": "none", "bgm_mood": "suspense", "sfx": ["footsteps"],
                "text": "Then Balloon Boy peeks his smug wooden face straight out of the left air vent.",
                "acting_direction": "witty comedic disbelief",
            },
            {
                "set": "hallway_corridor", "camera": "low_monster", "night": "NIGHT 2", "clock": "03:00 AM",
                "counter_start": 5, "counter_end": 5, "hero_pose": "peek_corner", "hero_mood": "determined",
                "hero_mask": False, "hero_holding": "flashlight",
                "animatronics": [{"name": "withered_bonnie", "zone": "auto", "action": "stalk"}],
                "fx": "flashlight_flicker", "bgm_mood": "suspense", "sfx": ["footsteps"],
                "text": "I step out into the flickering hallway as Withered Bonnie stomps straight toward me.",
                "acting_direction": "tense hushed urgency",
            },
            {
                "set": "dining", "camera": "side_sprint", "night": "NIGHT 3", "clock": "03:40 AM",
                "counter_start": 5, "counter_end": 5, "hero_pose": "sprint_profile", "hero_mood": "determined",
                "hero_mask": False, "hero_holding": "flashlight",
                "animatronics": [{"name": "toy_chica", "zone": "auto", "action": "lunge"}],
                "fx": "speed_lines", "bgm_mood": "speedrun", "sfx": ["klaxon"],
                "text": "By Night Three I'm sprinting past the arcade cabinets with Toy Chica right behind me!",
                "acting_direction": "high energy chase hype",
            },
            {
                "set": "prize_corner", "camera": "kneel_focus", "night": "NIGHT 4", "clock": "04:40 AM",
                "counter_start": 3, "counter_end": 2, "hero_pose": "kneel_repair", "hero_mood": "determined",
                "hero_mask": False, "hero_holding": "screwdriver",
                "animatronics": [{"name": "puppet", "zone": "auto", "action": "friendly"}],
                "fx": "none", "bgm_mood": "emotional", "sfx": ["music_box"],
                "text": "I drop to one knee and fix the jammed brass gear inside The Puppet's music box.",
                "acting_direction": "warm heartfelt wonder",
            },
            {
                "set": "office", "camera": "dutch_panic", "night": "NIGHT 6", "clock": "05:55 AM",
                "counter_start": 5, "counter_end": 3, "hero_pose": "panic_dodge", "hero_mood": "shocked",
                "hero_mask": False, "hero_holding": "watch", "sticky_notes": True,
                "animatronics": [{"name": "golden_freddy", "zone": "slumped_floor", "action": "lunge"}],
                "fx": "its_me", "bgm_mood": "cliffhanger", "sfx": ["jumpscare"],
                "text": "Time is frozen solid—yet Golden Freddy slowly stands up right in front of my desk!",
                "acting_direction": "chilling shocked terror",
            },
            {
                "set": "bus_stop", "camera": "busstop_reveal", "night": "6:00 AM", "clock": "06:00 AM",
                "counter_start": 5, "counter_end": 5, "hero_pose": "sit_chair", "hero_mood": "shocked",
                "hero_mask": False, "hero_holding": "coffee",
                "animatronics": [], "fx": "none", "bgm_mood": "cliffhanger", "sfx": ["six_am"],
                "text": "At sunrise I sit at the bus stop sipping coffee until my watch starts ticking backward.",
                "acting_direction": "eerie dramatic cliffhanger",
            },
        ],
        "shorts": [
            {"index": 1, "title": "What If You Could FREEZE TIME in FNAF 2? #Shorts", "banner_text": "FREEZE TIME IN FNAF 2", "description": "Watch the full episode! #Shorts #FNAF", "start_scene_idx": 0, "end_scene_idx": 2},
            {"index": 2, "title": "Outrunning Toy Chica in FNAF 2! #Shorts", "banner_text": "FNAF 2 SPEEDRUN", "description": "Watch the full episode! #Shorts #FNAF", "start_scene_idx": 3, "end_scene_idx": 5},
            {"index": 3, "title": "Golden Freddy Moved Inside Frozen Time?! #Shorts", "banner_text": "HE STILL MOVED?!", "description": "Watch the full episode! #Shorts #FNAF", "start_scene_idx": 6, "end_scene_idx": 7},
        ],
    }
    return sanitize_episode(sample, topic, cfg)


def generate_with_gemini(topic: dict, cfg: dict) -> dict:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise SystemExit("[ERROR] GEMINI_API_KEY is not set. Export GEMINI_API_KEY or run with --dry-run.")

    from google import genai
    client = genai.Client(api_key=api_key)
    models = [cfg["gemini"]["director_model"]] + list(cfg["gemini"].get("director_fallbacks", []))

    target_beats = int(cfg["episode"].get("target_scenes", 90))
    beats_per_act = max(12, round(target_beats / 3))

    # Pass 1: Master Blueprint + TOI Thumbnails
    outline, used_model = call_gemini_json(client, models, build_outline_prompt(topic), "Outline")
    acts = outline.get("acts") or [
        {"act_num": 1, "chapter_title": "Night 1-2: The Rule", "summary": topic["premise"]},
        {"act_num": 2, "chapter_title": "Night 3-4: Breaking the Game", "summary": "Exploring Dining, Vents, Parts & Service, and Prize Corner."},
        {"act_num": 3, "chapter_title": "Night 5-6: Final Stand & Twist", "summary": "Golden Freddy showdown, 6:00 AM sunrise escape, and Bus Stop twist."},
    ]

    all_beats = []
    chapters = []
    for ai, act in enumerate(acts[:3]):
        chapters.append({"scene_idx": len(all_beats), "title": act.get("chapter_title", f"Act {ai + 1}")})
        act_data, act_model = call_gemini_json(
            client, models, build_act_prompt(topic, outline, act, ai, beats_per_act), f"Act{ai + 1}"
        )
        used_model = act_model
        act_beats = act_data.get("beats") or act_data.get("scenes") or []
        print(f"[Director:Act{ai + 1}] Generated {len(act_beats)} rapid beats with {act_model}.")
        all_beats.extend(act_beats)

    n = len(all_beats)
    # Build 3 high-retention vertical Shorts spanning ~9 consecutive rapid beats (~42-50s each)
    shorts = [
        {
            "index": 1,
            "title": f"{outline.get('title', topic['title_seed'])[:78]} (Part 1) #Shorts",
            "banner_text": (outline.get("thumbnails", [{}])[0].get("top_text") or "NIGHT 1 HOOK"),
            "description": "Watch the FULL 8-minute FNAF What If episode on our channel! #Shorts #FNAF",
            "start_scene_idx": 0,
            "end_scene_idx": min(n - 1, 8),
        },
        {
            "index": 2,
            "title": f"{outline.get('title', topic['title_seed'])[:78]} (Part 2) #Shorts",
            "banner_text": (outline.get("thumbnails", [{}, {}])[1].get("top_text") or "THE TWIST"),
            "description": "Watch the FULL 8-minute FNAF What If episode on our channel! #Shorts #FNAF",
            "start_scene_idx": min(n - 1, n // 3),
            "end_scene_idx": min(n - 1, n // 3 + 8),
        },
        {
            "index": 3,
            "title": f"{outline.get('title', topic['title_seed'])[:78]} (Finale!) #Shorts",
            "banner_text": (outline.get("thumbnails", [{}, {}, {}])[2].get("top_text") or "FINAL BOSS"),
            "description": "Watch the FULL 8-minute FNAF What If episode on our channel! #Shorts #FNAF",
            "start_scene_idx": max(0, n - 10),
            "end_scene_idx": max(0, n - 1),
        },
    ]

    merged = {
        "episode_id": topic["id"],
        "title": outline.get("title", topic["title_seed"]),
        "description": outline.get("description", topic["premise"]),
        "tags": outline.get("tags", []),
        "counter_icon": outline.get("counter_icon", topic.get("counter_icon", "heart")),
        "generator_model": used_model,
        "thumbnails": outline.get("thumbnails", []),
        "chapters": chapters,
        "shorts": shorts,
        "scenes": all_beats,
    }
    sanitized = sanitize_episode(merged, topic, cfg)
    total_words = sum(len(ln["text"].split()) for s in sanitized["scenes"] for ln in s["lines"])
    print(f"[Director] Complete V4 episode: {len(sanitized['scenes'])} rapid visual beats, ~{total_words} words, 3 Shorts, 3 TOI thumbnails.")
    return sanitized


def main():
    parser = argparse.ArgumentParser(description="Generate V4 rapid-beat FNAF What If episode JSON.")
    parser.add_argument("--topic", type=str, default=None, help="Custom episode title/premise override.")
    parser.add_argument("--topic-id", type=str, default=None, help="Specific topic ID from config/topics.json.")
    parser.add_argument("--dry-run", action="store_true", help="Write built-in 8-beat offline demo.")
    parser.add_argument("--out", type=str, default=str(ROOT / "output" / "episode.json"))
    args = parser.parse_args()

    cfg = load_json(CONFIG_PATH)
    topics = load_json(TOPICS_PATH)
    topic = pick_topic(topics, args.topic, args.topic_id)

    episode = build_dry_run_episode(topic, cfg) if args.dry_run else generate_with_gemini(topic, cfg)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(episode, f, indent=2, ensure_ascii=False)
    print(f"[Director] Saved episode storyboard -> {out_path}")


if __name__ == "__main__":
    main()
