import os
import tempfile

_tmp_dir = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir.name}/test_ai_scenario.db"
os.environ["ADMIN_PIN"] = "1234"

from fastapi.testclient import TestClient  # noqa: E402
from sqlmodel import SQLModel  # noqa: E402
from app.database import engine, init_db  # noqa: E402
from app.main import app  # noqa: E402
from scripts.seed_ai_curation_demo import REJECTED_TEST_CASES, run_demo  # noqa: E402


def test_ai_mcp_curation_scenario_end_to_end():
    SQLModel.metadata.drop_all(engine)
    init_db()

    summary = run_demo()
    assert summary["approved_total"] == 14
    assert summary["banned_total"] == 3
    assert len(summary["categories"]) == 4

    # 驗證 TV 端 API 絕對不會洩漏任何被 Ban 的影片（玩具開箱、AI 農場、不當戀愛主題）
    with TestClient(app) as client:
        resp = client.get("/api/tv/home")
        assert resp.status_code == 200
        tv_cats = resp.json()["categories"]
        all_tv_ids = {v["youtube_id"] for c in tv_cats for v in c["videos"]}
        assert len(all_tv_ids) == 14
        for rej in REJECTED_TEST_CASES:
            assert rej["youtube_id"] not in all_tv_ids
            # 嘗試直接拉取被 Ban 影片的串流亦必須回傳 403
            r_stream = client.get(f"/api/tv/videos/{rej['youtube_id']}/stream")
            assert r_stream.status_code == 403
