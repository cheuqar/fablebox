import hmac
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlmodel import Session

from app.config import settings
from app.database import get_session
from app.models import Video, VideoStatus
from app.services import stream_resolver, video_service

router = APIRouter(prefix="/api/tv", tags=["TV"])


class WatchLogRequest(BaseModel):
    youtube_id: str
    completed: bool = False
    watched_sec: int = 0


class UnlockScreenTimeRequest(BaseModel):
    pin: str
    extra_minutes: int = 15


@router.get("/home")
def get_home(session: Session = Depends(get_session)):
    return video_service.get_tv_home_full(session)


@router.get("/screen-time")
def get_screen_time(session: Session = Depends(get_session)):
    return video_service.get_screen_time_status(session)


@router.post("/screen-time/unlock")
def unlock_screen_time(
    payload: UnlockScreenTimeRequest,
    session: Session = Depends(get_session),
):
    if settings.admin_pin and not hmac.compare_digest(payload.pin, settings.admin_pin):
        raise HTTPException(status_code=401, detail="Invalid Parent PIN")
    status = video_service.grant_extra_time(session, minutes=payload.extra_minutes)
    return {"unlocked": True, "screen_time": status}


@router.get("/videos/{youtube_id}/stream")
def get_video_stream(
    youtube_id: str,
    quality: Literal["muxed", "hd"] = Query(default="muxed"),
    session: Session = Depends(get_session),
):
    video = session.get(Video, youtube_id)
    if not video or video.status != VideoStatus.APPROVED:
        raise HTTPException(status_code=403, detail="Video is not approved for kids TV")

    screen_time = video_service.get_screen_time_status(session)
    if screen_time["locked"]:
        raise HTTPException(
            status_code=423,
            detail={
                "code": "SCREEN_TIME_LOCKED",
                "lock_reason": screen_time["lock_reason"],
                "screen_time": screen_time,
            },
        )

    try:
        if quality == "hd":
            return stream_resolver.resolve_youtube_stream_hd(youtube_id)
        return stream_resolver.resolve_youtube_stream(youtube_id)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Stream extraction failed: {exc}") from exc


@router.post("/watch-log")
def record_watch(payload: WatchLogRequest, session: Session = Depends(get_session)):
    video = session.get(Video, payload.youtube_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    entry = video_service.log_watch(
        session,
        payload.youtube_id,
        completed=payload.completed,
        watched_sec=payload.watched_sec,
    )
    return {
        "id": entry.id,
        "status": "logged",
        "screen_time": video_service.get_screen_time_status(session),
    }
