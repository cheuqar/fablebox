import os
import tempfile
import time
from datetime import datetime
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

_tmp_dir = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir.name}/test_v3.db"
os.environ["ADMIN_PIN"] = "2468"

from sqlmodel import Session, SQLModel  # noqa: E402
from app import mcp_server  # noqa: E402
from app.config import settings  # noqa: E402
from app.database import engine, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import CuratorRule, RuleType, VideoStatus  # noqa: E402
from app.services import curator_job, stream_resolver, video_service  # noqa: E402


@pytest.fixture(autouse=True)
def clean_db():
    stream_resolver.clear_stream_cache()
    SQLModel.metadata.drop_all(engine)
    init_db()
    yield


def test_sqlite_wal_mode_and_idempotent_migrations():
    with Session(engine) as session:
        mode = session.exec(text("PRAGMA journal_mode;")).scalar()
        fk = session.exec(text("PRAGMA foreign_keys;")).scalar()
        assert str(mode).lower() == "wal"
        assert fk == 1
    # Calling init_db again must be idempotent
    init_db()


def test_screen_time_daily_limit_bedtime_and_pin_unlock():
    with TestClient(app) as client:
        pin = settings.admin_pin
        headers = {"X-Admin-Pin": pin}

        with Session(engine) as session:
            cat = video_service.upsert_category(session, "Bluey", "🐶")
            video_service.add_curated_videos(
                session,
                [
                    {
                        "youtube_id": "st_vid_01",
                        "title": "Bluey: Sleepytime",
                        "channel_id": "ch1",
                        "channel_name": "Bluey",
                        "duration_sec": 420,
                        "category_id": cat.id,
                        "status": "approved",
                        "is_favorite": True,
                    }
                ],
            )
            # Set daily limit to 10 minutes
            video_service.update_family_settings(
                session, {"kid_name": "樂樂", "daily_limit_minutes": 10}
            )

        # Log 11 minutes watched
        r_log = client.post(
            "/api/tv/watch-log",
            json={"youtube_id": "st_vid_01", "watched_sec": 660, "completed": True},
        )
        assert r_log.status_code == 200
        assert r_log.json()["screen_time"]["locked"] is True
        assert r_log.json()["screen_time"]["lock_reason"] == "daily_limit"

        # Stream endpoint must return 423 Locked when screen time is exceeded
        r_locked = client.get("/api/tv/videos/st_vid_01/stream")
        assert r_locked.status_code == 423

        # Wrong PIN unlock returns 401
        r_bad_pin = client.post(
            "/api/tv/screen-time/unlock", json={"pin": "0000", "extra_minutes": 15}
        )
        assert r_bad_pin.status_code == 401

        # Correct PIN grants +15m and unlocks
        r_unlock = client.post(
            "/api/tv/screen-time/unlock", json={"pin": pin, "extra_minutes": 15}
        )
        assert r_unlock.status_code == 200
        assert r_unlock.json()["screen_time"]["locked"] is False
        assert r_unlock.json()["screen_time"]["effective_limit_minutes"] == 25

        # TV home includes favorites, recent, and screen_time
        home = client.get("/api/tv/home").json()
        assert home["screen_time"]["kid_name"] == "樂樂"
        assert len(home["favorites"]) == 1
        assert len(home["recent"]) == 1

        # Bedtime overnight window logic check (20:30 -> 07:00)
        with Session(engine) as session:
            video_service.update_family_settings(
                session,
                {"bedtime_enabled": True, "bedtime_start": "20:30", "bedtime_end": "07:00"},
            )
            late_night = datetime(2026, 12, 11, 21, 15).astimezone()
            midday = datetime(2026, 12, 11, 14, 0).astimezone()
            assert video_service.get_screen_time_status(session, now_local=late_night)["lock_reason"] == "bedtime"
            assert video_service.get_screen_time_status(session, now_local=midday)["locked"] is False

        # Stats endpoint works
        stats = client.get("/api/admin/stats?days=7", headers=headers)
        assert stats.status_code == 200
        assert stats.json()["episodes_today"] == 1
        assert stats.json()["today_minutes"] == 11.0


def test_admin_superpowers_inspect_preview_bulk_unban_and_category_ops():
    with TestClient(app) as client:
        headers = {"X-Admin-Pin": settings.admin_pin}

        # Verify PIN endpoint
        assert client.post("/api/admin/auth/verify", headers=headers).status_code == 200

        # Create & reorder & delete categories
        c1 = client.post(
            "/api/admin/categories",
            headers=headers,
            json={"name": "Cat A", "icon_emoji": "🐶", "sort_order": 1},
        ).json()
        c2 = client.post(
            "/api/admin/categories",
            headers=headers,
            json={"name": "Cat B", "icon_emoji": "🦕", "sort_order": 2},
        ).json()
        reordered = client.patch(
            "/api/admin/categories/reorder",
            headers=headers,
            json={"ordered_ids": [c2["id"], c1["id"]]},
        )
        assert reordered.status_code == 200
        assert reordered.json()["categories"][0]["id"] == c2["id"]

        # Add video & test search, preview, favorite, and cascade delete
        client.post(
            "/api/admin/videos",
            headers=headers,
            json=[
                {
                    "youtube_id": "abc12345678",
                    "title": "Dinosaur Song",
                    "channel_id": "ch_dino",
                    "channel_name": "Dino Lab",
                    "duration_sec": 210,
                    "category_id": c1["id"],
                    "status": "pending",
                }
            ],
        )
        search_res = client.get("/api/admin/videos?q=Dinosaur", headers=headers).json()
        assert len(search_res["videos"]) == 1
        assert search_res["counts"]["pending"] == 1

        # Preview stream works even for pending videos (unlike /api/tv/videos/{id}/stream)
        with patch.object(
            stream_resolver,
            "resolve_youtube_stream",
            return_value={
                "youtube_id": "abc12345678",
                "title": "Dinosaur Song",
                "duration_sec": 210,
                "stream_url": "https://example.com/preview.mp4",
                "audio_url": None,
                "ext": "mp4",
            },
        ):
            r_prev = client.get("/api/admin/videos/abc12345678/preview-stream", headers=headers)
            assert r_prev.status_code == 200
            assert r_prev.json()["stream_url"] == "https://example.com/preview.mp4"

        # Inspect YouTube URL endpoint
        with patch.object(
            stream_resolver,
            "inspect_youtube_url",
            return_value={
                "youtube_id": "abc12345678",
                "title": "Dinosaur Song",
                "channel_id": "ch_dino",
                "channel_name": "Dino Lab",
                "duration_sec": 210,
                "thumbnail_url": "https://i.ytimg.com/vi/abc12345678/hqdefault.jpg",
                "is_short": False,
                "description": "Educational",
            },
        ):
            insp = client.post(
                "/api/admin/videos/inspect",
                headers=headers,
                json={"url": "https://youtu.be/abc12345678"},
            )
            assert insp.status_code == 200
            assert insp.json()["already_exists"] is True
            assert insp.json()["existing_status"] == "pending"

        # Ban & unban channel
        client.post(
            "/api/admin/blocked-channels",
            headers=headers,
            json={"channel_id": "ch_spam", "channel_name": "Spam", "reason": "Ads"},
        )
        blocked_list = client.get("/api/admin/blocked-channels", headers=headers).json()
        assert len(blocked_list["blocked_channels"]) == 1
        client.delete("/api/admin/blocked-channels/ch_spam", headers=headers)
        assert len(client.get("/api/admin/blocked-channels", headers=headers).json()["blocked_channels"]) == 0

        # Delete video after logging a watch (verifies WatchLog cascade)
        client.post(
            "/api/tv/watch-log",
            json={"youtube_id": "abc12345678", "watched_sec": 60, "completed": False},
        )
        assert client.delete("/api/admin/videos/abc12345678", headers=headers).status_code == 200
        assert client.delete(f"/api/admin/categories/{c1['id']}", headers=headers).status_code == 200


def test_stream_resolver_url_parsing_expiry_and_shorts_filter():
    vid, is_short = stream_resolver.extract_youtube_id("https://www.youtube.com/shorts/XYZ12345678")
    assert vid == "XYZ12345678"
    assert is_short is True

    vid2, is_short2 = stream_resolver.extract_youtube_id("https://youtu.be/vAdXLDVkjVA?si=test")
    assert vid2 == "vAdXLDVkjVA"
    assert is_short2 is False

    now = time.time()
    exp = stream_resolver._parse_url_expiry(f"https://example.com/v.mp4?expire={int(now + 300)}", now)
    assert now + 170 <= exp <= now + 185

    # Curator job skips /shorts/ URLs even if duration is missing
    with Session(engine) as session:
        cat = video_service.upsert_category(session, "Test", "📺")
        rule = CuratorRule(rule_type=RuleType.SEARCH_QUERY, target_value="Bluey", category_id=cat.id)
        session.add(rule)
        session.commit()

        fake_info = {
            "entries": [
                {"id": "short_url_1", "title": "Bluey Fun", "url": "https://www.youtube.com/shorts/short_url_1"},
                {"id": "live_1", "title": "Bluey 24/7 Live", "duration": 999, "is_live": True},
                {"id": "full_1", "title": "Bluey Full Episode", "duration": 420, "channel_id": "ch_b"},
            ]
        }

        class FakeYDL:
            def __init__(self, opts):
                self.opts = opts

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def extract_info(self, url, download=False):
                return fake_info

        with patch("app.services.curator_job.yt_dlp.YoutubeDL", FakeYDL):
            report = curator_job.run_curator_job(session, rule_id=rule.id)

        assert report["total_added_pending"] == 1
        pending = video_service.list_videos(session, status=VideoStatus.PENDING)
        assert [v.youtube_id for v in pending] == ["full_1"]


def test_mcp_v2_policy_resource_and_new_tools():
    policy_text = mcp_server.get_curation_policy()
    assert "4–6" in policy_text or "Curation" in policy_text

    # Test family settings MCP tools
    updated = mcp_server.update_family_settings(kid_name="小晴", daily_limit_minutes=30)
    assert updated["settings"]["kid_name"] == "小晴"
    assert mcp_server.get_family_settings()["settings"]["daily_limit_minutes"] == 30

    # Test search_youtube automatically strips blocked channels
    mcp_server.ban_channel("ch_blocked", "Blocked Toy Channel", "Toys")
    with patch.object(
        stream_resolver,
        "search_youtube_candidates",
        return_value=[
            {
                "youtube_id": "bad_1",
                "title": "Toys",
                "channel_id": "ch_blocked",
                "channel_name": "Blocked Toy Channel",
                "duration_sec": 300,
                "thumbnail_url": "",
                "url": "https://www.youtube.com/watch?v=bad_1",
            },
            {
                "youtube_id": "good_1",
                "title": "Numberblocks Full",
                "channel_id": "ch_bbc",
                "channel_name": "BBC",
                "duration_sec": 300,
                "thumbnail_url": "",
                "url": "https://www.youtube.com/watch?v=good_1",
            },
        ],
    ):
        search_out = mcp_server.search_youtube("Numberblocks")
        assert search_out["skipped_blocked"] == 1
        assert search_out["count"] == 1
        assert search_out["candidates"][0]["youtube_id"] == "good_1"

    assert len(mcp_server.list_blocked_channels()) == 1
    assert mcp_server.unban_channel("ch_blocked")["removed"] is True
    assert "daily_breakdown" in mcp_server.get_watch_stats(days=7)
