import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

# Ensure isolated temporary SQLite DB before importing app modules
_tmp_dir = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir.name}/test_kids_tv.db"
os.environ["ADMIN_PIN"] = "9999"

from sqlmodel import Session, SQLModel, select  # noqa: E402
from app.database import engine, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import BlockedChannel, Category, CuratorRule, RuleType, Video, VideoStatus  # noqa: E402
from app.services import curator_job, stream_resolver, video_service  # noqa: E402


@pytest.fixture(autouse=True)
def clean_db():
    SQLModel.metadata.drop_all(engine)
    init_db()
    yield


def test_health_and_default_seed_on_lifespan():
    with TestClient(app) as client:
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}

        # Admin endpoint requires PIN
        unauth = client.get("/api/admin/categories")
        assert unauth.status_code == 401

        from app.config import settings
        auth = client.get("/api/admin/categories", headers={"X-Admin-Pin": settings.admin_pin})
        assert auth.status_code == 200
        names = [c["name"] for c in auth.json()["categories"]]
        assert "Bluey" in names
        assert "Numberblocks" in names


def test_video_curation_and_blacklist_enforcement():
    with Session(engine) as session:
        cat = video_service.upsert_category(session, "Bluey", "🐶", sort_order=1)

        # Add two videos (one approved, one pending)
        res = video_service.add_curated_videos(
            session,
            [
                {
                    "youtube_id": "vid_bluey_01",
                    "title": "Bluey: Keepy Uppy",
                    "channel_id": "ch_bluey",
                    "channel_name": "Bluey Official",
                    "duration_sec": 420,
                    "category_id": cat.id,
                    "status": "approved",
                    "curation_note": "Official full episode",
                },
                {
                    "youtube_id": "vid_bad_01",
                    "title": "Weird Unboxing Video",
                    "channel_id": "ch_spam",
                    "channel_name": "Spam Toys",
                    "duration_sec": 300,
                    "category_id": cat.id,
                    "status": "pending",
                },
            ],
        )
        assert res["added_count"] == 2

        # TV home should ONLY show approved videos
        tv_home = video_service.get_tv_home(session)
        assert len(tv_home) == 1
        assert len(tv_home[0]["videos"]) == 1
        assert tv_home[0]["videos"][0]["youtube_id"] == "vid_bluey_01"

        # Ban vid_bad_01
        upd = video_service.update_videos(
            session, [{"youtube_id": "vid_bad_01", "status": "banned"}]
        )
        assert upd["updated_count"] == 1

        # Re-adding a banned video must be rejected
        re_add = video_service.add_curated_videos(
            session,
            [
                {
                    "youtube_id": "vid_bad_01",
                    "title": "Weird Unboxing Video",
                    "channel_id": "ch_spam",
                    "category_id": cat.id,
                    "status": "approved",
                }
            ],
        )
        assert re_add["added_count"] == 0
        assert "vid_bad_01" in re_add["skipped_banned"]

        # Banning a channel cascades to existing videos and blocks future videos
        ban_res = video_service.ban_channel(session, "ch_bluey", "Bluey Test", "Test ban")
        assert ban_res["banned_existing_videos"] == 1
        assert video_service.get_tv_home(session) == []

        future_add = video_service.add_curated_videos(
            session,
            [
                {
                    "youtube_id": "vid_bluey_02",
                    "title": "Another Bluey",
                    "channel_id": "ch_bluey",
                    "category_id": cat.id,
                    "status": "approved",
                }
            ],
        )
        assert future_add["added_count"] == 0
        assert "vid_bluey_02" in future_add["skipped_banned"]


def test_merge_categories_atomic():
    with Session(engine) as session:
        c1 = video_service.upsert_category(session, "Maths", "➕", sort_order=1)
        c2 = video_service.upsert_category(session, "Numberblocks", "🔢", sort_order=2)
        target = video_service.upsert_category(session, "數學與邏輯", "🧠", sort_order=0)

        video_service.add_curated_videos(
            session,
            [
                {"youtube_id": "m1", "title": "Counting 1-10", "channel_id": "ch1", "category_id": c1.id, "status": "approved"},
                {"youtube_id": "m2", "title": "Numberblocks Ep 1", "channel_id": "ch2", "category_id": c2.id, "status": "approved"},
            ],
        )
        rule = CuratorRule(rule_type=RuleType.CHANNEL, target_value="@Numberblocks", category_id=c2.id)
        session.add(rule)
        session.commit()

        merged = video_service.merge_categories(session, [c1.id, c2.id], target.id)
        assert merged["moved_videos"] == 2
        assert merged["moved_rules"] == 1
        assert merged["deleted_categories"] == 2

        remaining = video_service.list_categories(session, include_inactive=True)
        assert len(remaining) == 1
        assert remaining[0]["name"] == "數學與邏輯"
        assert remaining[0]["approved_count"] == 2


def test_tv_stream_endpoint_blocks_unapproved_and_caches():
    with TestClient(app) as client:
        with Session(engine) as session:
            cat = video_service.upsert_category(session, "Science", "🦕")
            video_service.add_curated_videos(
                session,
                [
                    {"youtube_id": "pending_vid", "title": "Not Approved", "channel_id": "c1", "category_id": cat.id, "status": "pending"},
                    {"youtube_id": "ok_vid", "title": "Approved Dino", "channel_id": "c1", "category_id": cat.id, "status": "approved"},
                ],
            )

        # Unapproved must return 403
        r_forbidden = client.get("/api/tv/videos/pending_vid/stream")
        assert r_forbidden.status_code == 403

        # Approved calls stream_resolver
        fake_payload = {
            "youtube_id": "ok_vid",
            "title": "Approved Dino",
            "duration_sec": 300,
            "stream_url": "https://example.com/fake.mp4",
            "ext": "mp4",
        }
        with patch.object(stream_resolver, "resolve_youtube_stream", return_value=fake_payload) as mock_res:
            r_ok = client.get("/api/tv/videos/ok_vid/stream")
            assert r_ok.status_code == 200
            assert r_ok.json()["stream_url"] == "https://example.com/fake.mp4"
            mock_res.assert_called_once_with("ok_vid")


def test_curator_job_filters_shorts_and_excluded_keywords():
    with Session(engine) as session:
        cat = video_service.upsert_category(session, "Bluey", "🐶")
        rule = CuratorRule(
            rule_type=RuleType.SEARCH_QUERY,
            target_value="Bluey full episode",
            category_id=cat.id,
            min_duration_sec=90,
            exclude_keywords="unboxing,reaction",
        )
        session.add(rule)
        session.commit()

        fake_ydl_info = {
            "entries": [
                {"id": "short_1", "title": "Bluey Clip", "duration": 45, "channel_id": "ch1"},
                {"id": "spam_1", "title": "Bluey Toy Unboxing!", "duration": 600, "channel_id": "ch2"},
                {"id": "good_1", "title": "Bluey: Sleepytime Full Episode", "duration": 430, "channel_id": "ch_official", "channel": "Bluey"},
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
                return fake_ydl_info

        with patch("app.services.curator_job.yt_dlp.YoutubeDL", FakeYDL):
            report = curator_job.run_curator_job(session, max_per_rule=5)

        assert report["rules_processed"] == 1
        assert report["total_added_pending"] == 1
        vids = video_service.list_videos(session, status=VideoStatus.PENDING)
        assert len(vids) == 1
        assert vids[0].youtube_id == "good_1"


def test_mcp_server_tools_end_to_end():
    from app import mcp_server

    cats = mcp_server.list_categories(include_inactive=True)
    assert isinstance(cats, list)

    c_new = mcp_server.upsert_category(name="恐龍世界", icon_emoji="🦖", sort_order=1)
    assert c_new["name"] == "恐龍世界"

    add_res = mcp_server.add_curated_videos(
        [
            {
                "youtube_id": "dino_01",
                "title": "All About T-Rex",
                "channel_id": "ch_sci",
                "channel_name": "SciShow Kids",
                "duration_sec": 320,
                "category_id": c_new["id"],
                "status": "approved",
                "curation_note": "Educational and safe for 5yo",
            }
        ]
    )
    assert add_res["added_count"] == 1

    listed = mcp_server.list_videos(status="approved")
    assert len(listed) == 1
    assert listed[0]["youtube_id"] == "dino_01"
