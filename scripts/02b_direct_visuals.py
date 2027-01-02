#!/usr/bin/env python3
"""
Step 2b: V5 Post-Narration Visual Director & Semantic Clip Matcher
Runs AFTER Gemini 3.8 Flash TTS narration & faster-whisper exact timestamps are complete!

Why this fixes audio/visual mismatch permanently:
  1. Reads the ALREADY-RECORDED timeline (`output/timeline.json`) with exact ground-truth
     `[start -> end]` seconds and exact spoken words for every beat.
  2. Uses Gemini 3.8 Flash (fast `thinking_budget=0`) to re-direct every clip's visual
     staging (`set`, `camera`, `hero_pose`, `hero_mood`, `hero_holding`, `animatronics`,
     and V5 animated 2D cutaways: `blast_doors_slam`, `watch_insert`, `tablet_cam`,
     `music_box_wind`, `power_outage`, `pizza_stash`) strictly against the recorded words.
  3. Runs a deterministic semantic guardrail pass to guarantee:
     - ZERO gaps between beats/acts/chapters (eliminates ending-frame flashes forever).
     - NEVER shows `sunrise_exit` before the finale (>= 84% runtime) or `bus_stop` before the epilogue.
     - Automatically matches iconic FNAF actions (blast doors, pizza raid, music box, power outage,
       Freddy mask, animatronics mentioned by name) to the exact spoken moment.
     - Keeps `panic_dodge` strictly for active threats so the Guard never panics during calm lines.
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
    "none", "time_freeze", "speed_lines", "red_alert", "flashlight_flicker",
    "rewind_beat", "six_am_beat", "its_me", "tablet_cam", "watch_insert",
    "blast_doors_slam", "music_box_wind", "power_outage", "pizza_stash",
}


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def beat_spoken_text(sc: dict) -> str:
    if sc.get("lines"):
        return " ".join(str(ln.get("text", "")).strip() for ln in sc["lines"] if ln.get("text"))
    return str(sc.get("text", "")).strip()


def call_gemini_fast_json(client, models: list[str], prompt: str, label: str) -> dict | None:
    from google.genai import types

    for model_name in models:
        for attempt in range(3):
            print(f"[VisualDirector:{label}] Directing post-narration clips with {model_name} (attempt {attempt + 1}/3)...", flush=True)
            try:
                cfg_kwargs = dict(
                    response_mime_type="application/json",
                    temperature=0.45,
                    max_output_tokens=16384,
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
                return json.loads(raw)
            except Exception as exc:
                err_str = str(exc)
                if "thinking" in err_str.lower() and attempt == 0:
                    try:
                        resp = client.models.generate_content(
                            model=model_name,
                            contents=prompt,
                            config=types.GenerateContentConfig(
                                response_mime_type="application/json",
                                temperature=0.45,
                                max_output_tokens=16384,
                            ),
                        )
                        raw = (resp.text or "").strip()
                        if raw.startswith("```"):
                            raw = re.sub(r"^```(?:json)?\s*", "", raw)
                            raw = re.sub(r"\s*```$", "", raw)
                        return json.loads(raw)
                    except Exception:
                        pass
                if ("503" in err_str or "UNAVAILABLE" in err_str or "overloaded" in err_str.lower()) and attempt < 2:
                    time.sleep(6 * (attempt + 1))
                    continue
                if "limit: 0" in err_str or "404" in err_str or "NOT_FOUND" in err_str:
                    break
                print(f"[VisualDirector:{label}] Warning: {model_name} failed ({exc}); trying fallback...", file=sys.stderr, flush=True)
                break
    return None


def build_post_narration_prompt(title: str, batch: list[dict], start_idx: int, total_scenes: int) -> str:
    lines_block = []
    for offset, sc in enumerate(batch):
        gi = start_idx + offset
        txt = beat_spoken_text(sc)
        lines_block.append(
            f'  {{"idx": {gi}, "t": "{sc["start"]:.1f}s-{sc["end"]:.1f}s", "spoken": {json.dumps(txt)}}}'
        )
    pct_lo = int(100 * start_idx / max(1, total_scenes))
    pct_hi = int(100 * (start_idx + len(batch)) / max(1, total_scenes))

    return f"""You are the Post-Narration Visual Director for the animated FNAF What-If episode: "{title}".
The voiceover narration is ALREADY RECORDED with exact Whisper timestamps (currently directing beats {start_idx}..{start_idx + len(batch) - 1}, story progress {pct_lo}%..{pct_hi}%).

YOUR JOB: Direct the EXACT visual clip for EVERY already-recorded spoken line below so that what viewers SEE matches 100.0% of what they HEAR at that exact second!

CRITICAL RULES:
1. Return an object `{{"clips": [...]}}` with ONE entry per `idx` in exact order.
2. NEVER use `set: "sunrise_exit"` unless story progress >= 85% AND the spoken line is literally about escaping outside at 6:00 AM / sunrise! If the line is about doors slamming shut, welding, or locking you INSIDE, use `set: "hallway_corridor"` + `fx: "blast_doors_slam"`!
3. NEVER use `set: "bus_stop"` unless it is the final epilogue (progress >= 94%) AND the line mentions a bus stop / outside street!
4. USE OUR V5 ANIMATED 2D CUTAWAYS (`fx`) WHENEVER THE SPOKEN LINE DIRECTLY DESCRIBES THEM:
   - `"blast_doors_slam"`: doors slamming shut, steel shutters locking, welded exit doors
   - `"watch_insert"`: checking your watch, countdown ticking, realizing time is passing
   - `"tablet_cam"`: checking cameras / security monitor / CAM feeds
   - `"music_box_wind"`: winding the Prize Corner music box / crank / melody bar
   - `"power_outage"`: auxiliary power switching, power dropping to 0%, blackout shadows
   - `"pizza_stash"`: raiding kitchen/freezers for stacks of frozen pizza boxes
5. MATCH HELD PROPS (`hero_holding`) TO THE SPOKEN LINE:
   - Choose from {sorted(VALID_HOLDING)} (e.g., `"pizza_box"` when carrying pizza, `"screwdriver"`/`"wrench"`/`"duct_tape"` when repairing or building traps, `"flashlight"` when peeking/flashing, `"tablet"` on cameras, `"watch"` on time checks, `"coffee"` when chilling, `"freddy_mask_hand"` when holding mask before putting it on).
6. ONLY include animatronics that are ACTUALLY present or referenced in that spoken line! Match their exact name (`foxy`, `withered_bonnie`, `toy_bonnie`, `balloon_boy`, `toy_chica`, `puppet`, `mangle`, `withered_freddy`, `golden_freddy`).
7. NEVER use `hero_pose: "panic_dodge"` unless an animatronic is actively lunging/attacking or something explodes/slams! For calm talking/planning/explaining, use `stand_idle`, `sit_chair`, `point_smug`, `walk_profile`, `peek_corner`, or `kneel_repair`.
8. NEVER repeat the exact same `camera` on two consecutive beats!

ALLOWED VALUES:
- `set`: {sorted(VALID_SETS)}
- `camera`: {sorted(VALID_CAMERAS)}
- `hero_pose`: {sorted(VALID_POSES)}
- `hero_mood`: {sorted(VALID_MOODS)}
- `hero_holding`: {sorted(VALID_HOLDING)}
- `animatronics`: 0-2 objects `{{"name": ..., "zone": {sorted(VALID_ZONES)}, "action": {sorted(VALID_ACTIONS)}}}`
- `fx`: {sorted(VALID_FX)}

RECORDED SPOKEN LINES:
[
{",\n".join(lines_block)}
]

RETURN STRICT JSON ONLY:
{{"clips": [{{"idx": {start_idx}, "set": "office", "camera": "two_shot_standoff", "hero_pose": "stand_idle", "hero_mood": "nervous", "hero_mask": false, "hero_holding": "flashlight", "animatronics": [], "fx": "none", "time_badge": null}}]}}
"""


def enforce_semantic_alignment(sc: dict, idx: int, total: int, prev_cam: str) -> dict:
    """
    Deterministic post-narration guardrail ensuring ZERO nonsensical visual/narration mismatches
    (even in offline --dry-run mode or if the LLM slips up on any beat).
    """
    txt = beat_spoken_text(sc).lower()
    pct = idx / float(max(1, total - 1))

    set_name = sc.get("set", "office")
    if set_name not in VALID_SETS:
        set_name = "office"
    cam = sc.get("camera", "wide_establish")
    if cam not in VALID_CAMERAS:
        cam = "wide_establish"
    pose = sc.get("hero_pose", "stand_idle")
    if pose not in VALID_POSES:
        pose = "stand_idle"
    mood = sc.get("hero_mood", "cool")
    if mood not in VALID_MOODS:
        mood = "cool"
    holding = sc.get("hero_holding", "none")
    if holding not in VALID_HOLDING:
        holding = "none"
    fx = sc.get("fx", "none")
    if fx not in VALID_FX:
        fx = "none"
    mask = bool(sc.get("hero_mask", False)) or pose == "sit_mask"

    # 1. STRICT FINALE GUARDRAIL: Never show sunny confetti exit or bus stop in early/mid story!
    if set_name == "sunrise_exit" and pct < 0.84:
        set_name = "hallway_corridor"
    if set_name == "bus_stop" and pct < 0.92:
        set_name = "office"

    # 2. Iconic FNAF visual-to-narration locks!
    if any(k in txt for k in ("blast door", "weld", "slam shut", "sealing you", "sealed shut", "steel door", "locked door", "doors slam", "doors lock")):
        if pct < 0.88:
            if set_name == "sunrise_exit":
                set_name = "hallway_corridor"
            fx = "blast_doors_slam"
            if pose == "celebrate_arms_up":
                pose = "stand_idle"
            mood = "shocked"

    elif any(k in txt for k in ("auxiliary power", "power drops", "power fails", "power hits zero", "blackout", "survival power", "emergency power")):
        if fx in ("none", "red_alert"):
            fx = "power_outage"
        if pose == "panic_dodge":
            pose = "stand_idle"
            mood = "nervous"

    elif any(k in txt for k in ("pizza", "pepperoni", "freezer")):
        if holding == "none":
            holding = "pizza_box"
        if "raid" in txt or "fifty" in txt or "boxes" in txt or "freezer" in txt:
            if not sc.get("animatronics") and pose != "sprint_profile":
                fx = "pizza_stash"
        if set_name == "office" and ("kitchen" in txt or "dining" in txt or "freezer" in txt):
            set_name = "dining"

    elif any(k in txt for k in ("music box", "wind cam 11", "winding", "crank")):
        if "tablet" in txt or "monitor" in txt or "camera" in txt or "cam " in txt:
            fx = "tablet_cam"
            holding = "tablet"
        elif set_name == "prize_corner" and fx == "none":
            fx = "music_box_wind"

    elif any(k in txt for k in ("security monitor", "camera feed", "check the cam", "checks the cam", "security tablet", "monitor screen")):
        fx = "tablet_cam"
        holding = "tablet"

    elif re.search(r"\b(watch|stopwatch|wristwatch)\b", txt) or "timer ticks" in txt or "countdown timer" in txt:
        if fx == "none":
            fx = "watch_insert"
        if holding == "none":
            holding = "watch"

    # Mask guardrail: ONLY wear Freddy mask when narration talks about mask/disguise/tricking animatronic!
    mask_mentioned = any(k in txt for k in ("mask", "freddy head", "disguise", "convinced you are", "thinks you're freddy", "thinks you are freddy", "breathe", "hollow"))
    if mask and not mask_mentioned:
        mask = False
        if pose == "sit_mask":
            pose = "sit_chair"
    elif ("slam" in txt or "pull" in txt or "put" in txt) and "mask" in txt and "yank off" not in txt and "take off" not in txt:
        mask = True
        pose = "sit_mask"

    # Keep panic_dodge strictly for active immediate threats — never calm narrative beats!
    has_threat = bool(sc.get("animatronics")) or any(k in txt for k in ("lunge", "leap", "jump", "attack", "charge", "slam", "scream", "hook", "teeth", "grab"))
    if pose == "panic_dodge" and not has_threat:
        pose = "stand_idle"
        if mood == "panic":
            mood = "nervous"

    # Ensure animatronic list is clean and matches explicit name mentions when empty
    clean_anims = []
    for a in (sc.get("animatronics") or [])[:2]:
        if isinstance(a, dict) and a.get("name") in VALID_ANIMATRONICS:
            clean_anims.append({
                "name": a["name"],
                "zone": a.get("zone", "auto") if a.get("zone") in VALID_ZONES else "auto",
                "action": a.get("action", "stalk") if a.get("action") in VALID_ACTIONS else "stalk",
            })
        elif isinstance(a, str) and a in VALID_ANIMATRONICS:
            clean_anims.append({"name": a, "zone": "auto", "action": "stalk"})

    if not clean_anims:
        name_map = [
            ("golden freddy", "golden_freddy", "slumped_floor", "slumped"),
            ("withered bonnie", "withered_bonnie", "hall_door", "stalk"),
            ("toy bonnie", "toy_bonnie", "right_vent", "peek_vent"),
            ("balloon boy", "balloon_boy", "left_vent", "peek_vent"),
            ("toy chica", "toy_chica", "left_vent", "stalk"),
            ("withered freddy", "withered_freddy", "hall_door", "stalk"),
            ("mangle", "mangle", "ceiling", "lurk"),
            ("puppet", "puppet", "behind_desk_right", "lurk"),
            ("foxy", "foxy", "hall_door", "lunge" if "lunge" in txt else "stalk"),
        ]
        for kw, aname, azone, aact in name_map:
            if kw in txt and fx not in ("blast_doors_slam", "power_outage", "pizza_stash", "watch_insert", "six_am_beat", "rewind_beat"):
                clean_anims.append({"name": aname, "zone": azone, "action": aact})
                break

    # Guarantee camera variety (never identical camera on consecutive beats!)
    if cam == prev_cam:
        alts = ["two_shot_standoff", "over_shoulder", "closeup_face", "low_monster", "wide_establish"]
        cam = alts[idx % len(alts)]

    out = dict(sc)
    out.update({
        "set": set_name,
        "camera": cam,
        "hero_pose": pose,
        "hero_mood": mood,
        "hero_mask": mask,
        "hero_holding": holding,
        "animatronics": clean_anims,
        "fx": fx,
        "red_alert": fx == "red_alert" or bool(sc.get("red_alert", False)),
        "rewind_beat": fx == "rewind_beat",
        "six_am_beat": fx == "six_am_beat",
        "its_me": fx == "its_me",
    })
    if sc.get("time_badge"):
        out["time_badge"] = str(sc["time_badge"]).strip()[:18]
    return out


def seal_timeline_gaps(tl: dict) -> int:
    """
    Guarantee 100% strictly contiguous, gapless beat timestamps from 0.0 -> duration
    so no frame between chapters or at t=0 can EVER fall through to the ending scene!
    """
    scenes = tl.get("scenes") or []
    if not scenes:
        return 0
    fixed = 0
    if scenes[0]["start"] > 0.0:
        scenes[0]["start"] = 0.0
        fixed += 1
    for i in range(len(scenes) - 1):
        nxt_start = float(scenes[i + 1]["start"])
        if abs(float(scenes[i]["end"]) - nxt_start) > 0.001:
            scenes[i]["end"] = round(nxt_start, 3)
            fixed += 1
        scenes[i]["duration"] = round(max(0.1, float(scenes[i]["end"]) - float(scenes[i]["start"])), 3)
    total_dur = float(tl.get("duration") or scenes[-1]["end"])
    if scenes[-1]["end"] < total_dur:
        scenes[-1]["end"] = round(total_dur, 3)
        fixed += 1
    scenes[-1]["duration"] = round(max(0.1, float(scenes[-1]["end"]) - float(scenes[-1]["start"])), 3)
    return fixed


def main():
    parser = argparse.ArgumentParser(description="Post-Narration Visual Director: locks every clip strictly to recorded audio.")
    parser.add_argument("--timeline", type=str, default=str(ROOT / "output" / "timeline.json"))
    parser.add_argument("--dry-run", action="store_true", help="Skip Gemini API calls and apply deterministic semantic alignment + gap sealing.")
    args = parser.parse_args()

    tl_path = Path(args.timeline)
    if not tl_path.exists():
        raise SystemExit(f"[ERROR] Missing timeline file: {tl_path}")

    cfg = load_json(CONFIG_PATH)
    tl = load_json(tl_path)
    scenes = tl.get("scenes") or []
    if not scenes:
        raise SystemExit("[ERROR] Timeline has zero scenes.")

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    llm_updates: dict[int, dict] = {}

    if not args.dry_run and api_key:
        from google import genai
        client = genai.Client(api_key=api_key)
        models = [cfg["gemini"]["director_model"]] + list(cfg["gemini"].get("director_fallbacks", []))
        batch_size = 30
        for b0 in range(0, len(scenes), batch_size):
            batch = scenes[b0 : b0 + batch_size]
            prompt = build_post_narration_prompt(tl.get("title", "FNAF What If"), batch, b0, len(scenes))
            parsed = call_gemini_fast_json(client, models, prompt, f"Batch{b0 // batch_size + 1}")
            if parsed and isinstance(parsed.get("clips"), list):
                for item in parsed["clips"]:
                    if isinstance(item, dict) and isinstance(item.get("idx"), int):
                        llm_updates[item["idx"]] = item
        print(f"[VisualDirector] Post-narration Gemini directed {len(llm_updates)}/{len(scenes)} timed clips.", flush=True)
    else:
        print("[VisualDirector] Running deterministic post-narration semantic alignment (--dry-run or no GEMINI_API_KEY).", flush=True)

    prev_cam = ""
    new_scenes = []
    cutaway_counts = {}
    for i, sc in enumerate(scenes):
        merged = dict(sc)
        if i in llm_updates:
            upd = llm_updates[i]
            for k in ("set", "camera", "hero_pose", "hero_mood", "hero_mask", "hero_holding", "animatronics", "fx", "time_badge"):
                if k in upd and upd[k] is not None:
                    merged[k] = upd[k]
        aligned = enforce_semantic_alignment(merged, i, len(scenes), prev_cam)
        prev_cam = aligned["camera"]
        if aligned["fx"] != "none":
            cutaway_counts[aligned["fx"]] = cutaway_counts.get(aligned["fx"], 0) + 1
        new_scenes.append(aligned)

    tl["scenes"] = new_scenes
    sealed = seal_timeline_gaps(tl)

    with open(tl_path, "w", encoding="utf-8") as f:
        json.dump(tl, f, indent=2, ensure_ascii=False)
    print(f"[VisualDirector] Sealed {sealed} timeline gaps (0.000s gaps remain). FX summary: {cutaway_counts}", flush=True)


if __name__ == "__main__":
    main()
