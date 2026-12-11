from contextlib import asynccontextmanager
from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session

from app.config import settings
from app.database import engine, init_db
from app.routers import admin, tv
from app.services import curator_job, video_service

scheduler = BackgroundScheduler()


def scheduled_curator_task() -> None:
    with Session(engine) as session:
        curator_job.run_curator_job(session)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    with Session(engine) as session:
        if not video_service.list_categories(session, include_inactive=True):
            video_service.upsert_category(session, "Bluey", "🐶", sort_order=1)
            video_service.upsert_category(session, "Numberblocks", "🔢", sort_order=2)
            video_service.upsert_category(session, "自然與科學", "🦕", sort_order=3)

    scheduler.add_job(
        scheduled_curator_task,
        "interval",
        hours=settings.curator_cron_hours,
        id="youtube_curator_job",
        replace_existing=True,
    )
    scheduler.start()
    yield
    scheduler.shutdown()


origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()] or ["*"]

app = FastAPI(title="Kids TV Curator API", version="0.3.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tv.router)
app.include_router(admin.router)


@app.get("/health")
def health_check():
    return {"status": "ok"}
