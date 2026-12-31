#!/usr/bin/env python3
"""
Step 1: Episode Script & Visual Storyboard Generator (Gemini 4 Neon)
Generates an 8-9 minute (~1,450 word, 32-36 scene) FNAF 'What If' episode JSON
plus 3 standalone vertical Shorts specs and 3 custom 16:9 thumbnail specs.

Usage:
  python3 scripts/01_generate_episode.py
  python3 scripts/01_generate_episode.py --topic "What If You Had 1000 IQ in FNAF 2?"
  python3 scripts/01_generate_episode.py --dry-run
"""

import argparse
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config" / "studio.config.json"
TOPICS_PATH = ROOT / "config" / "topics.json"

VALID_SETS = {"office", "dining", "parts_service", "prize_corner", "sunrise_exit", "bus_stop"}
VALID_CAMERAS = {
    "wide_establish", "over_shoulder", "low_monster",
    "side_sprint", "closeup_face", "kneel_focus", "busstop_reveal",
}
VALID_POSES = {"stand", "sit_mask_coffee", "sprint_profile", "kneel_repair"}
VALID_MOODS = {"cool", "panic", "determined", "happy"}
VALID_HOLDING = {"none", "flashlight", "coffee", "tablet", "screwdriver"}
VALID_ANIMATRONICS = {
    "puppet", "foxy", "withered_bonnie", "toy_bonnie", "balloon_boy",
    "toy_chica", "mangle", "withered_freddy", "golden_freddy",
}
VALID_BGM = {"suspense", "speedrun", "emotional", "victory", "cliffhanger"}
VALID_SFX = {"music_box", "rewind", "klaxon", "six_am", "jumpscare", "footsteps", "power_down"}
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
    # If all topics completed, recycle the oldest one with a remix suffix
    first = dict(queue[0])
    first["id"] = f"{first['id']}_remix"
    return first


def build_prompt(topic: dict, cfg: dict) -> str:
    ep = cfg["episode"]
    return f"""You are the head writer and 3D animation director for a viral animated YouTube channel in the exact pacing, humor, emotional stakes, and visual storytelling style of TOI Histoire / FNAF "What If" stories.

Create a COMPLETE, tightly paced **{ep['target_minutes']}-minute** (~{ep['target_words']} spoken words across **{ep['target_scenes']} distinct scenes**) episode based on this premise:
- Title Seed: {topic['title_seed']}
- Premise: {topic['premise']}
- Floating Counter Icon: {topic.get('counter_icon', 'heart')}
- Starting Counter Value: {topic.get('counter_start', 100)}

STORYTELLING RULES:
1. Hook viewers in the VERY FIRST 4 SECONDS with an immediate high-stakes visual image and question (no "Hey guys welcome back").
2. Structure across escalating acts:
   - Act 1 (Scenes 0-6): Night 1 discovery, hilarious early fails/deaths, learning the mechanic.
   - Act 2 (Scenes 7-15): Night 2-3 mastery, chaotic comedic speedrun strategies, leaving the office to explore the Dining Area and Parts & Service.
   - Act 3 (Scenes 16-22): Night 4 emotional twist inside the Prize Corner (fixing The Puppet's music box / earning an unlikely ally).
   - Act 4 (Scenes 23-29): Night 5-6 brutal escalation, counter drops to critical danger, final showdown against Golden Freddy & full roster.
   - Act 5 (Scenes 30-{ep['target_scenes'] - 1}): 6:00 AM sunrise escape, heartfelt breathing room, and a jaw-dropping bus-stop cliffhanger teaser for the sequel.
3. Write EVERY spoken line for **Gemini 3.8 Flash TTS** expressive voice acting:
   - Give each line a concise `acting_direction` (e.g., "Fast breathless hook, excited", "Hushed terrified whisper", "Deadpan comedic disbelief", "Triumpant energetic speedrun hype", "Soft warm emotional relief").
   - You may sprinkle natural inline vocal cues `<laugh>`, `<sigh>`, or `<short pause>` sparingly (at most 1 per 3-4 lines, never spam them).
   - Keep sentences punchy, conversational, vivid, and rhythmic so the narrator sounds human and magnetic.
4. Vary `set`, `camera`, `hero_pose`, `hero_mood`, and `animatronics` across consecutive scenes so the animation stays visually dynamic!
5. Include 3 standalone high-retention **YouTube Shorts** slices (`shorts` array, 3 items), each spanning 2 to 4 consecutive scenes (~35-55 seconds total) that work brilliantly as vertical viral clips (e.g. Short 1: the wild opening hook + first fail; Short 2: the funniest speedrun/exploration beat; Short 3: the 1-life Golden Freddy climax or bus-stop twist).
6. Include 3 click-worthy 16:9 thumbnail text pairs (`thumbnails` array, 3 items, each `top_text` <= 16 chars, `bottom_text` <= 16 chars).

STRICT ALLOWED VALUES (use ONLY these exact strings):
- `set`: {sorted(VALID_SETS)}
- `camera`: {sorted(VALID_CAMERAS)}
- `hero_pose`: {sorted(VALID_POSES)}
- `hero_mood`: {sorted(VALID_MOODS)}
- `hero_holding`: {sorted(VALID_HOLDING)}
- `animatronics`: array of 0-3 items from {sorted(VALID_ANIMATRONICS)}
- `counter_icon`: {sorted(VALID_ICONS)}
- `bgm_mood`: {sorted(VALID_BGM)}
- `sfx`: array of 0-2 items from {sorted(VALID_SFX)}

RETURN STRICT JSON ONLY matching this exact schema:
{{
  "episode_id": "{topic['id']}",
  "title": "High-CTR YouTube Title (<= 70 chars)",
  "description": "Engaging 2-paragraph YouTube description (chapters will be appended automatically).",
  "tags": ["10-15 relevant FNAF What If YouTube tags"],
  "counter_icon": "{topic.get('counter_icon', 'heart')}",
  "thumbnails": [
    {{"variant": 1, "top_text": "SHORT PUNCHY", "bottom_text": "IN FNAF 2!"}},
    {{"variant": 2, "top_text": "1 LIFE LEFT...", "bottom_text": "NIGHT 6"}},
    {{"variant": 3, "top_text": "I BROKE FNAF", "bottom_text": "SPEEDRUN!"}}
  ],
  "chapters": [
    {{"scene_idx": 0, "title": "Night 1: The Rule"}},
    {{"scene_idx": 7, "title": "Breaking the Game"}},
    {{"scene_idx": 16, "title": "The Prize Corner Secret"}},
    {{"scene_idx": 23, "title": "Night 6: Final Stand"}},
    {{"scene_idx": 30, "title": "6:00 AM... Or Is It?"}}
  ],
  "scenes": [
    {{
      "id": "s01",
      "set": "office",
      "camera": "wide_establish",
      "night": "NIGHT 1",
      "clock": "12:00 AM",
      "counter_start": {topic.get('counter_start', 100)},
      "counter_end": {topic.get('counter_start', 100)},
      "show_counter": true,
      "hero_pose": "stand",
      "hero_mood": "cool",
      "hero_mask": false,
      "hero_holding": "flashlight",
      "animatronics": ["withered_bonnie"],
      "sticky_notes": false,
      "red_alert": false,
      "rewind_beat": false,
      "six_am_beat": false,
      "its_me": false,
      "bgm_mood": "suspense",
      "sfx": ["footsteps"],
      "lines": [
        {{
          "text": "Spoken narration line here.",
          "acting_direction": "Energetic, intriguing YouTube storyteller hook",
          "pause": 0.25
        }}
      ]
    }}
  ],
  "shorts": [
    {{
      "index": 1,
      "title": "Short viral title #Shorts #FNAF",
      "banner_text": "100 LIVES IN FNAF 2",
      "description": "Watch the full episode on the channel!",
      "start_scene_idx": 0,
      "end_scene_idx": 2
    }},
    {{
      "index": 2,
      "title": "Second viral short title #Shorts #FNAF",
      "banner_text": "THE SPEEDRUN STRAT",
      "description": "Watch the full episode on the channel!",
      "start_scene_idx": 10,
      "end_scene_idx": 12
    }},
    {{
      "index": 3,
      "title": "Third viral short title #Shorts #FNAF",
      "banner_text": "NIGHT 6 FINAL BOSS",
      "description": "Watch the full episode on the channel!",
      "start_scene_idx": 25,
      "end_scene_idx": 27
    }}
  ]
}}
"""


def sanitize_episode(data: dict, topic: dict, cfg: dict) -> dict:
    """Validate and clamp all enum fields so the 3D engine can NEVER crash on malformed LLM output."""
    default_icon = data.get("counter_icon", topic.get("counter_icon", "heart"))
    if default_icon not in VALID_ICONS:
        default_icon = "heart"
    data["episode_id"] = data.get("episode_id") or topic["id"]
    data["topic_id"] = topic["id"]
    data["counter_icon"] = default_icon
    data["title"] = (data.get("title") or topic["title_seed"])[:95]
    data["description"] = data.get("description") or topic["premise"]
    data["tags"] = list(dict.fromkeys((data.get("tags") or []) + cfg["youtube"]["default_tags"]))[:25]

    raw_scenes = data.get("scenes") or []
    if not raw_scenes:
        raise ValueError("Generated episode JSON contains zero scenes!")

    clean_scenes = []
    for idx, sc in enumerate(raw_scenes):
        set_name = sc.get("set", "office")
        if set_name not in VALID_SETS:
            set_name = "office"
        cam = sc.get("camera", "wide_establish")
        if cam not in VALID_CAMERAS:
            cam = "wide_establish"
        pose = sc.get("hero_pose", "stand")
        if pose not in VALID_POSES:
            pose = "stand"
        mood = sc.get("hero_mood", "cool")
        if mood not in VALID_MOODS:
            mood = "cool"
        holding = sc.get("hero_holding", "flashlight")
        if holding not in VALID_HOLDING:
            holding = "none"
        bgm = sc.get("bgm_mood", "suspense")
        if bgm not in VALID_BGM:
            bgm = "suspense"
        anims = [a for a in (sc.get("animatronics") or []) if a in VALID_ANIMATRONICS][:3]
        sfx = [s for s in (sc.get("sfx") or []) if s in VALID_SFX][:2]
        icon = sc.get("counter_icon", default_icon)
        if icon not in VALID_ICONS:
            icon = default_icon

        raw_lines = sc.get("lines") or []
        clean_lines = []
        for ln in raw_lines:
            if isinstance(ln, str):
                txt = ln.strip()
                if txt:
                    clean_lines.append({"text": txt, "acting_direction": "Expressive storyteller", "pause": 0.25})
            elif isinstance(ln, dict):
                txt = str(ln.get("text", "")).strip()
                if txt:
                    clean_lines.append({
                        "text": txt,
                        "acting_direction": str(ln.get("acting_direction", "Expressive storyteller")).strip(),
                        "pause": max(0.08, min(1.2, float(ln.get("pause", 0.24)))),
                    })
        if not clean_lines:
            clean_lines = [{"text": "The hallway falls dead silent.", "acting_direction": "Tense whisper", "pause": 0.3}]

        clean_scenes.append({
            "id": sc.get("id") or f"s{idx + 1:02d}",
            "set": set_name,
            "camera": cam,
            "night": str(sc.get("night", "NIGHT 1"))[:14],
            "clock": str(sc.get("clock", "12:00 AM"))[:12],
            "counter_icon": icon,
            "counter_start": int(sc.get("counter_start", topic.get("counter_start", 100))),
            "counter_end": int(sc.get("counter_end", sc.get("counter_start", topic.get("counter_start", 100)))),
            "show_counter": bool(sc.get("show_counter", True)),
            "hero_pose": pose,
            "hero_mood": mood,
            "hero_mask": bool(sc.get("hero_mask", False)),
            "hero_holding": holding,
            "animatronics": anims,
            "sticky_notes": bool(sc.get("sticky_notes", False)),
            "red_alert": bool(sc.get("red_alert", False)),
            "rewind_beat": bool(sc.get("rewind_beat", False)),
            "six_am_beat": bool(sc.get("six_am_beat", False)),
            "its_me": bool(sc.get("its_me", False)),
            "bgm_mood": bgm,
            "sfx": sfx,
            "lines": clean_lines,
        })

    data["scenes"] = clean_scenes
    n = len(clean_scenes)

    # Validate thumbnails (always 3)
    thumbs = data.get("thumbnails") or []
    defaults = [
        {"variant": 1, "top_text": "100 LIVES", "bottom_text": "IN FNAF 2!"},
        {"variant": 2, "top_text": "1 LIFE LEFT...", "bottom_text": "NIGHT 6"},
        {"variant": 3, "top_text": "I BROKE FNAF 2", "bottom_text": "SPEEDRUN!"},
    ]
    clean_thumbs = []
    for i in range(3):
        src = thumbs[i] if i < len(thumbs) and isinstance(thumbs[i], dict) else defaults[i]
        clean_thumbs.append({
            "variant": i + 1,
            "top_text": str(src.get("top_text", defaults[i]["top_text"]))[:22],
            "bottom_text": str(src.get("bottom_text", defaults[i]["bottom_text"]))[:22],
        })
    data["thumbnails"] = clean_thumbs

    # Validate chapters
    raw_ch = data.get("chapters") or []
    clean_ch = []
    for ch in raw_ch:
        if isinstance(ch, dict):
            sidx = max(0, min(n - 1, int(ch.get("scene_idx", 0))))
            clean_ch.append({"scene_idx": sidx, "title": str(ch.get("title", "Chapter"))[:60]})
    if not clean_ch or clean_ch[0]["scene_idx"] != 0:
        clean_ch.insert(0, {"scene_idx": 0, "title": "The Night Shift Begins"})
    data["chapters"] = clean_ch

    # Validate 3 vertical Shorts slices
    raw_shorts = data.get("shorts") or []
    clean_shorts = []
    target_shorts = cfg["episode"].get("shorts_count", 3)
    for i in range(target_shorts):
        if i < len(raw_shorts) and isinstance(raw_shorts[i], dict):
            sh = raw_shorts[i]
            s0 = max(0, min(n - 1, int(sh.get("start_scene_idx", 0))))
            s1 = max(s0, min(n - 1, int(sh.get("end_scene_idx", min(n - 1, s0 + 2)))))
            clean_shorts.append({
                "index": i + 1,
                "title": str(sh.get("title", f"{data['title']} (Part {i + 1}) #Shorts"))[:95],
                "banner_text": str(sh.get("banner_text", f"PART {i + 1}"))[:24],
                "description": str(sh.get("description", "Watch the full FNAF What If episode on our channel! #Shorts #FNAF")),
                "start_scene_idx": s0,
                "end_scene_idx": s1,
            })
        else:
            step = max(1, n // target_shorts)
            s0 = min(n - 1, i * step)
            s1 = min(n - 1, s0 + max(0, min(2, step - 1)))
            clean_shorts.append({
                "index": i + 1,
                "title": f"{data['title']} — Part {i + 1} #Shorts #FNAF"[:95],
                "banner_text": f"PART {i + 1}",
                "description": "Watch the full FNAF What If episode on our channel! #Shorts #FNAF",
                "start_scene_idx": s0,
                "end_scene_idx": s1,
            })
    data["shorts"] = clean_shorts
    return data


def build_dry_run_episode(topic: dict, cfg: dict) -> dict:
    """Offline 4-scene demo episode for CI smoke tests and instant local verification."""
    sample = {
        "episode_id": f"{topic['id']}_dryrun",
        "title": topic["title_seed"],
        "description": f"{topic['premise']}\n\nMade with FNAF What If Studio (V3 Hybrid 3D TOI Engine).",
        "tags": cfg["youtube"]["default_tags"],
        "counter_icon": topic.get("counter_icon", "heart"),
        "thumbnails": [
            {"variant": 1, "top_text": "100 LIVES", "bottom_text": "IN FNAF 2!"},
            {"variant": 2, "top_text": "1 LIFE LEFT...", "bottom_text": "NIGHT 6"},
            {"variant": 3, "top_text": "I BROKE FNAF 2", "bottom_text": "SPEEDRUN!"},
        ],
        "chapters": [
            {"scene_idx": 0, "title": "Night 1: 100 Lives"},
            {"scene_idx": 1, "title": "Outrunning Withered Foxy"},
            {"scene_idx": 2, "title": "Fixing The Puppet's Music Box"},
            {"scene_idx": 3, "title": "The Bus Stop Twist"},
        ],
        "scenes": [
            {
                "id": "s01", "set": "office", "camera": "over_shoulder",
                "night": "NIGHT 1", "clock": "12:00 AM",
                "counter_start": 100, "counter_end": 99, "show_counter": True,
                "hero_pose": "sit_mask_coffee", "hero_mood": "cool", "hero_mask": True, "hero_holding": "coffee",
                "animatronics": ["withered_bonnie", "balloon_boy"],
                "sticky_notes": True, "red_alert": False, "rewind_beat": True, "six_am_beat": False, "its_me": False,
                "bgm_mood": "suspense", "sfx": ["rewind"],
                "lines": [
                    {"text": "What if you took the night shift at Freddy Fazbear's Pizza with one hundred glowing lives floating above your head?", "acting_direction": "Fast energetic YouTube storyteller hook", "pause": 0.25},
                    {"text": "On attempt one, I forgot the music box and learned the hard way that a glowing counter rewinds time.", "acting_direction": "Witty comedic disbelief", "pause": 0.30},
                ],
            },
            {
                "id": "s02", "set": "dining", "camera": "side_sprint",
                "night": "NIGHT 3", "clock": "02:15 AM",
                "counter_start": 64, "counter_end": 64, "show_counter": True,
                "hero_pose": "sprint_profile", "hero_mood": "determined", "hero_mask": False, "hero_holding": "flashlight",
                "animatronics": ["foxy", "toy_bonnie"],
                "sticky_notes": False, "red_alert": True, "rewind_beat": False, "six_am_beat": False, "its_me": False,
                "bgm_mood": "speedrun", "sfx": ["footsteps", "klaxon"],
                "lines": [
                    {"text": "By Night Three, horror turned into a full-blown speedrun straight through the dining hall.", "acting_direction": "High-energy breathless chase hype", "pause": 0.25},
                ],
            },
            {
                "id": "s03", "set": "prize_corner", "camera": "kneel_focus",
                "night": "NIGHT 4", "clock": "04:40 AM",
                "counter_start": 32, "counter_end": 32, "show_counter": True,
                "hero_pose": "kneel_repair", "hero_mood": "determined", "hero_mask": False, "hero_holding": "screwdriver",
                "animatronics": ["puppet"],
                "sticky_notes": False, "red_alert": False, "rewind_beat": False, "six_am_beat": False, "its_me": False,
                "bgm_mood": "emotional", "sfx": ["music_box"],
                "lines": [
                    {"text": "Then I stopped running, grabbed a screwdriver, and repaired The Puppet's jammed music box right in front of her.", "acting_direction": "Warm heartfelt wonder", "pause": 0.30},
                ],
            },
            {
                "id": "s04", "set": "bus_stop", "camera": "busstop_reveal",
                "night": "6:00 AM", "clock": "06:00 AM",
                "counter_start": 1, "counter_end": 100, "show_counter": True,
                "hero_pose": "stand", "hero_mood": "panic", "hero_mask": False, "hero_holding": "coffee",
                "animatronics": [],
                "sticky_notes": False, "red_alert": False, "rewind_beat": False, "six_am_beat": False, "its_me": False,
                "bgm_mood": "cliffhanger", "sfx": ["six_am"],
                "lines": [
                    {"text": "I walked out into the sunrise on one last life—until the bus stop poster for Fazbear's Fright reset my counter straight back to one hundred.", "acting_direction": "Chilling dramatic twist reveal", "pause": 0.40},
                ],
            },
        ],
        "shorts": [
            {"index": 1, "title": "What If You Had 100 LIVES in FNAF 2? #Shorts", "banner_text": "100 LIVES IN FNAF 2", "description": "Watch the full episode on the channel! #Shorts #FNAF", "start_scene_idx": 0, "end_scene_idx": 0},
            {"index": 2, "title": "Turning FNAF 2 Into a Speedrun! #Shorts", "banner_text": "FNAF 2 SPEEDRUN", "description": "Watch the full episode on the channel! #Shorts #FNAF", "start_scene_idx": 1, "end_scene_idx": 2},
            {"index": 3, "title": "The Bus Stop Twist at 6:00 AM... #Shorts", "banner_text": "THE 6AM TWIST", "description": "Watch the full episode on the channel! #Shorts #FNAF", "start_scene_idx": 3, "end_scene_idx": 3},
        ],
    }
    return sanitize_episode(sample, topic, cfg)


def generate_with_gemini(topic: dict, cfg: dict) -> dict:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise SystemExit("[ERROR] GEMINI_API_KEY is not set. Export GEMINI_API_KEY or run with --dry-run.")

    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    prompt = build_prompt(topic, cfg)
    models = [cfg["gemini"]["director_model"]] + list(cfg["gemini"].get("director_fallbacks", []))

    import time
    last_err = None
    for model_name in models:
        for attempt in range(3):
            print(f"[Director] Generating episode '{topic['title_seed']}' with {model_name} (attempt {attempt + 1}/3) ...")
            try:
                # Note: Do NOT pass legacy thinkingBudget to Gemini 3.8/4 models!
                resp = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        temperature=0.85,
                        max_output_tokens=32768,
                    ),
                )
                raw_text = (resp.text or "").strip()
                # Strip markdown fences if the model wrapped JSON
                if raw_text.startswith("```"):
                    raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
                    raw_text = re.sub(r"\s*```$", "", raw_text)
                parsed = json.loads(raw_text)
                sanitized = sanitize_episode(parsed, topic, cfg)
                sanitized["generator_model"] = model_name
                total_words = sum(len(ln["text"].split()) for s in sanitized["scenes"] for ln in s["lines"])
                print(f"[Director] Success with {model_name}: {len(sanitized['scenes'])} scenes, ~{total_words} words, {len(sanitized['shorts'])} Shorts.")
                return sanitized
            except Exception as exc:
                err_str = str(exc)
                last_err = exc
                if ("503" in err_str or "UNAVAILABLE" in err_str or "overloaded" in err_str.lower()) and attempt < 2:
                    wait_s = 8 * (attempt + 1)
                    print(f"[Director] {model_name} temporarily busy (503); retrying in {wait_s}s...", file=sys.stderr)
                    time.sleep(wait_s)
                    continue
                if "limit: 0" in err_str or "404" in err_str or "NOT_FOUND" in err_str:
                    print(f"[Director] {model_name} unavailable on this key tier; skipping to next fallback.", file=sys.stderr)
                    break
                print(f"[Director] Warning: {model_name} failed ({exc}); trying fallback...", file=sys.stderr)
                break

    raise SystemExit(f"[ERROR] All Gemini director models failed. Last error: {last_err}")


def main():
    parser = argparse.ArgumentParser(description="Generate FNAF What If episode JSON with Gemini 4.")
    parser.add_argument("--topic", type=str, default=None, help="Custom episode title/premise override.")
    parser.add_argument("--topic-id", type=str, default=None, help="Specific topic ID from config/topics.json.")
    parser.add_argument("--dry-run", action="store_true", help="Write built-in 4-scene offline demo without calling Gemini.")
    parser.add_argument("--out", type=str, default=str(ROOT / "output" / "episode.json"), help="Output episode JSON path.")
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
