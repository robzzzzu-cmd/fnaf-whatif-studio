#!/usr/bin/env python3
"""
One-time helper to generate your YOUTUBE_REFRESH_TOKEN for GitHub Actions.

Setup:
  1. Go to Google Cloud Console -> APIs & Services -> Enable 'YouTube Data API v3'.
  2. Create OAuth 2.0 Client ID (Desktop App) and download client_secrets.json.
  3. Run: python3 scripts/get_youtube_token.py client_secrets.json
  4. Copy YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, and YOUTUBE_REFRESH_TOKEN
     into your GitHub repo -> Settings -> Secrets and variables -> Actions.
"""

import json
import sys
from pathlib import Path


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/get_youtube_token.py path/to/client_secrets.json")
        sys.exit(1)

    secrets_path = Path(sys.argv[1])
    if not secrets_path.exists():
        print(f"File not found: {secrets_path}")
        sys.exit(1)

    from google_auth_oauthlib.flow import InstalledAppFlow

    scopes = [
        "https://www.googleapis.com/auth/youtube.upload",
        "https://www.googleapis.com/auth/youtube",
    ]
    flow = InstalledAppFlow.from_client_secrets_file(str(secrets_path), scopes=scopes)
    creds = flow.run_local_server(port=0, access_type="offline", prompt="consent")

    raw = json.loads(secrets_path.read_text(encoding="utf-8"))
    info = raw.get("installed") or raw.get("web") or {}

    print("\n=== ADD THESE 3 SECRETS TO GITHUB ACTIONS ===\n")
    print(f"YOUTUBE_CLIENT_ID     = {info.get('client_id', creds.client_id)}")
    print(f"YOUTUBE_CLIENT_SECRET = {info.get('client_secret', creds.client_secret)}")
    print(f"YOUTUBE_REFRESH_TOKEN = {creds.refresh_token}")
    print("\n=============================================\n")


if __name__ == "__main__":
    main()
