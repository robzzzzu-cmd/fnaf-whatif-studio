#!/usr/bin/env python3
"""
Step 4: Automated YouTube Publisher (Full 8-9 Min Episode + 3 Staggered Vertical Shorts)
- Uploads output/episode_full.mp4 with auto-generated YouTube chapters + custom thumbnail (thumb_01.png).
- Uploads output/short_01.mp4 .. short_03.mp4 linking back to the full episode.
- Supports staggered Shorts scheduling (+18h, +42h, +66h) via --privacy scheduled.
- Gracefully exits 0 if YOUTUBE_* secrets are not configured yet (so Actions artifacts still succeed).
"""

import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config" / "studio.config.json"
TOPICS_PATH = ROOT / "config" / "topics.json"
OUT_DIR = ROOT / "output"


def load_json(path: Path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def mark_topic_completed(topic_id: str, video_id: str | None = None):
    if not TOPICS_PATH.exists():
        return
    data = load_json(TOPICS_PATH)
    changed = False
    for item in data.get("queue", []):
        if item.get("id") == topic_id and item.get("status") != "completed":
            item["status"] = "completed"
            item["completed_at"] = dt.datetime.now(dt.timezone.utc).isoformat()
            if video_id:
                item["youtube_id"] = video_id
            changed = True
            break
    if changed:
        with open(TOPICS_PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
            f.write("\n")
        print(f"[YouTube] Marked topic '{topic_id}' as completed in config/topics.json.")


def build_youtube_client():
    cid = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    csec = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    rtok = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()
    if not (cid and csec and rtok):
        return None

    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build

    # Omit scopes= so Google OAuth refreshes using the exact scope(s) granted to the user's refresh token
    creds = Credentials(
        token=None,
        refresh_token=rtok,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=cid,
        client_secret=csec,
    )
    creds.refresh(Request())
    return build("youtube", "v3", credentials=creds)


def upload_video(youtube, file_path: Path, title: str, description: str, tags: list[str], category_id: str, privacy: str, publish_at: str | None = None) -> str:
    from googleapiclient.http import MediaFileUpload

    status = {
        "privacyStatus": "private" if publish_at else privacy,
        "selfDeclaredMadeForKids": False,
    }
    if publish_at:
        status["publishAt"] = publish_at

    body = {
        "snippet": {
            "title": title[:99],
            "description": description[:4900],
            "tags": tags[:25],
            "categoryId": category_id,
        },
        "status": status,
    }

    media = MediaFileUpload(str(file_path), chunksize=8 * 1024 * 1024, resumable=True, mimetype="video/mp4")
    req = youtube.videos().insert(part="snippet,status", body=body, media_body=media)
    resp = None
    while resp is None:
        prog, resp = req.next_chunk()
        if prog:
            print(f"[YouTube] Uploading {file_path.name}: {int(prog.progress() * 100)}%")
    vid_id = resp["id"]
    print(f"[YouTube] Uploaded {file_path.name} -> https://youtu.be/{vid_id} (privacy={status['privacyStatus']}{' publishAt=' + publish_at if publish_at else ''})")
    return vid_id


def main():
    parser = argparse.ArgumentParser(description="Upload full episode + 3 vertical Shorts to YouTube.")
    parser.add_argument("--privacy", choices=["private", "unlisted", "public", "scheduled"], default=None)
    parser.add_argument("--mark-completed", action="store_true", help="Mark the episode completed in config/topics.json.")
    parser.add_argument("--skip-upload", action="store_true", help="Skip YouTube API calls (useful for artifact-only runs).")
    args = parser.parse_args()

    cfg = load_json(CONFIG_PATH)
    tl_path = OUT_DIR / "timeline.json"
    if not tl_path.exists():
        raise SystemExit(f"[ERROR] Missing {tl_path}")
    tl = load_json(tl_path)

    privacy = args.privacy or os.environ.get("YOUTUBE_PRIVACY") or cfg["youtube"].get("default_privacy", "private")
    if args.skip_upload:
        print("[YouTube] --skip-upload set. Artifacts remain available for manual download.")
        if args.mark_completed:
            mark_topic_completed(tl.get("topic_id", tl["episode_id"]))
        return

    youtube = build_youtube_client()
    if youtube is None:
        print("[YouTube] YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN not set.")
        print("[YouTube] Skipping upload gracefully — download your MP4s & thumbnails from the workflow artifacts!")
        if args.mark_completed:
            mark_topic_completed(tl.get("topic_id", tl["episode_id"]))
        return

    cat_id = str(cfg["youtube"].get("category_id", "20"))
    full_mp4 = OUT_DIR / "episode_full.mp4"
    if not full_mp4.exists():
        raise SystemExit(f"[ERROR] Missing {full_mp4}")

    # Build YouTube description with automatic chapters
    chapters_lines = [f"{ch['time']} {ch['title']}" for ch in tl.get("chapters", [])]
    full_desc = tl["description"].strip()
    if chapters_lines:
        full_desc += "\n\nChapters:\n" + "\n".join(chapters_lines)

    full_privacy = "public" if privacy == "scheduled" else privacy
    full_vid_id = upload_video(
        youtube,
        full_mp4,
        title=tl["title"],
        description=full_desc,
        tags=tl.get("tags", []),
        category_id=cat_id,
        privacy=full_privacy,
        publish_at=None,
    )

    # Set custom thumbnail (prefer YouTube-safe <2MB JPEG from AI thumbnail generator, else PNG)
    thumb_jpg = OUT_DIR / "thumb_01.jpg"
    thumb_png = OUT_DIR / "thumb_01.png"
    thumb_path = None
    thumb_mime = "image/jpeg"
    if thumb_jpg.exists():
        thumb_path = thumb_jpg
        thumb_mime = "image/jpeg"
    elif thumb_png.exists():
        if thumb_png.stat().st_size > 1_950_000:
            try:
                from PIL import Image
                Image.open(thumb_png).convert("RGB").save(thumb_jpg, format="JPEG", quality=92, optimize=True)
                thumb_path = thumb_jpg
                thumb_mime = "image/jpeg"
            except Exception:
                thumb_path = thumb_png
                thumb_mime = "image/png"
        else:
            thumb_path = thumb_png
            thumb_mime = "image/png"

    if thumb_path is not None:
        try:
            from googleapiclient.http import MediaFileUpload
            youtube.thumbnails().set(
                videoId=full_vid_id,
                media_body=MediaFileUpload(str(thumb_path), mimetype=thumb_mime),
            ).execute()
            print(f"[YouTube] Set custom thumbnail {thumb_path.name} ({thumb_path.stat().st_size // 1024} KB) on {full_vid_id}")
        except Exception as exc:
            print(f"[YouTube] Warning: Could not set custom thumbnail ({exc}). Channel may need phone verification.", file=sys.stderr)

    # Upload 3 vertical Shorts linking back to the full episode
    spacing_hrs = cfg["youtube"].get("shorts_spacing_hours", [18, 42, 66])
    now_utc = dt.datetime.now(dt.timezone.utc)
    uploaded_shorts = []

    for i, sh in enumerate(tl.get("shorts", [])):
        sh_mp4 = OUT_DIR / f"short_{sh['index']:02d}.mp4"
        if not sh_mp4.exists():
            print(f"[YouTube] Missing {sh_mp4}, skipping Short #{sh['index']}.")
            continue
        sh_title = sh["title"]
        if "#Shorts" not in sh_title and "#shorts" not in sh_title:
            sh_title = f"{sh_title[:90]} #Shorts"
        sh_desc = (
            f"{sh.get('description', '').strip()}\n\n"
            f"Watch the FULL 8-minute episode here: https://youtu.be/{full_vid_id}\n"
            f"#Shorts #FNAF #FiveNightsAtFreddys #FNAFWhatIf"
        )
        pub_at = None
        if privacy == "scheduled":
            hrs = spacing_hrs[i] if i < len(spacing_hrs) else (i + 1) * 24
            pub_at = (now_utc + dt.timedelta(hours=hrs)).replace(microsecond=0).isoformat().replace("+00:00", "Z")

        sh_id = upload_video(
            youtube,
            sh_mp4,
            title=sh_title,
            description=sh_desc,
            tags=list(dict.fromkeys(["Shorts", "FNAF Shorts"] + tl.get("tags", []))),
            category_id=cat_id,
            privacy=full_privacy,
            publish_at=pub_at,
        )
        uploaded_shorts.append({"index": sh["index"], "video_id": sh_id, "publish_at": pub_at})

    summary = {
        "episode_id": tl["episode_id"],
        "full_video_id": full_vid_id,
        "full_video_url": f"https://youtu.be/{full_vid_id}",
        "shorts": uploaded_shorts,
    }
    with open(OUT_DIR / "publish_summary.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"[YouTube] Published full episode + {len(uploaded_shorts)} Shorts cleanly!")

    if args.mark_completed:
        mark_topic_completed(tl.get("topic_id", tl["episode_id"]), video_id=full_vid_id)


if __name__ == "__main__":
    main()
