import hmac
import time
from collections import defaultdict
from typing import Any, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import BaseModel
from sqlmodel import Session, select

from app.config import settings
from app.database import get_session
from app.models import BlockedChannel, CuratorRule, RuleType, Video, VideoStatus
from app.services import curator_job, stream_resolver, video_service

# Simple in-memory PIN rate limiter: {client_ip: [failure_timestamps]}
_PIN_FAILURES: dict[str, list[float]] = defaultdict(list)
_PIN_WINDOW_SEC = 60.0
_PIN_MAX_FAILURES = 15


def verify_admin_pin(
    request: Request,
    x_admin_pin: Optional[str] = Header(default=None),
) -> None:
    if not settings.admin_pin:
        return

    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    recent = [ts for ts in _PIN_FAILURES[client_ip] if now - ts < _PIN_WINDOW_SEC]
    _PIN_FAILURES[client_ip] = recent
    if len(recent) >= _PIN_MAX_FAILURES:
        raise HTTPException(status_code=429, detail="Too many failed PIN attempts. Please wait a minute.")

    provided = x_admin_pin or ""
    if not hmac.compare_digest(provided, settings.admin_pin):
        _PIN_FAILURES[client_ip].append(now)
        raise HTTPException(status_code=401, detail="Invalid Admin PIN")

    _PIN_FAILURES.pop(client_ip, None)


router = APIRouter(
    prefix="/api/admin",
    tags=["Admin"],
    dependencies=[Depends(verify_admin_pin)],
)


class CategoryUpsertRequest(BaseModel):
    id: Optional[int] = None
    name: str
    icon_emoji: str = "📺"
    sort_order: int = 0
    is_active: bool = True


class CategoryReorderRequest(BaseModel):
    ordered_ids: list[int]


class CategoryMergeRequest(BaseModel):
    source_category_ids: list[int]
    target_category_id: int


class VideosBatchUpdateRequest(BaseModel):
    updates: list[dict[str, Any]]


class VideoInspectRequest(BaseModel):
    url: str


class BanChannelRequest(BaseModel):
    channel_id: str
    channel_name: str = ""
    reason: str = ""


class RuleCreateRequest(BaseModel):
    rule_type: RuleType
    target_value: str
    category_id: Optional[int] = None
    min_duration_sec: int = 90
    max_duration_sec: Optional[int] = None
    exclude_keywords: str = "unboxing,reaction,toy review,shorts"


class RuleUpdateRequest(BaseModel):
    target_value: Optional[str] = None
    category_id: Optional[int] = None
    min_duration_sec: Optional[int] = None
    max_duration_sec: Optional[int] = None
    exclude_keywords: Optional[str] = None
    is_enabled: Optional[bool] = None


class FamilySettingsUpdateRequest(BaseModel):
    kid_name: Optional[str] = None
    daily_limit_minutes: Optional[int] = None
    max_episodes_per_day: Optional[int] = None
    bedtime_enabled: Optional[bool] = None
    bedtime_start: Optional[str] = None
    bedtime_end: Optional[str] = None
    cookies_from_browser: Optional[str] = None


class GrantTimeRequest(BaseModel):
    minutes: int = 15


@router.post("/auth/verify")
def verify_pin_endpoint():
    return {"ok": True}


@router.get("/categories")
def list_categories(session: Session = Depends(get_session)):
    return {"categories": video_service.list_categories(session, include_inactive=True)}


@router.post("/categories")
def upsert_category(payload: CategoryUpsertRequest, session: Session = Depends(get_session)):
    return video_service.upsert_category(
        session,
        name=payload.name,
        icon_emoji=payload.icon_emoji,
        sort_order=payload.sort_order,
        is_active=payload.is_active,
        category_id=payload.id,
    )


@router.patch("/categories/reorder")
def reorder_categories(payload: CategoryReorderRequest, session: Session = Depends(get_session)):
    return {"categories": video_service.reorder_categories(session, payload.ordered_ids)}


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, session: Session = Depends(get_session)):
    try:
        return video_service.delete_category(session, category_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/categories/merge")
def merge_categories(payload: CategoryMergeRequest, session: Session = Depends(get_session)):
    try:
        return video_service.merge_categories(
            session,
            source_category_ids=payload.source_category_ids,
            target_category_id=payload.target_category_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/videos")
def list_videos(
    status: Optional[VideoStatus] = None,
    category_id: Optional[int] = None,
    q: Optional[str] = None,
    favorite_only: bool = False,
    limit: int = 50,
    offset: int = 0,
    session: Session = Depends(get_session),
):
    return {
        "videos": video_service.list_videos(
            session,
            status=status,
            category_id=category_id,
            limit=limit,
            offset=offset,
            q=q,
            favorite_only=favorite_only,
        ),
        "counts": video_service.get_video_counts(session),
    }


@router.post("/videos/inspect")
def inspect_video(payload: VideoInspectRequest, session: Session = Depends(get_session)):
    try:
        meta = stream_resolver.inspect_youtube_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"YouTube metadata fetch failed: {exc}") from exc

    existing = session.get(Video, meta["youtube_id"])
    blocked = session.get(BlockedChannel, meta["channel_id"])
    meta["already_exists"] = existing is not None
    meta["existing_status"] = existing.status.value if existing else None
    meta["channel_is_blocked"] = blocked is not None
    meta["blocked_reason"] = blocked.reason if blocked else ""
    return meta


@router.get("/videos/{youtube_id}/preview-stream")
def preview_video_stream(youtube_id: str, session: Session = Depends(get_session)):
    video = session.get(Video, youtube_id)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    try:
        return stream_resolver.resolve_youtube_stream(youtube_id)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Preview extraction failed: {exc}") from exc


@router.post("/videos")
def add_videos(items: list[dict[str, Any]], session: Session = Depends(get_session)):
    return video_service.add_curated_videos(session, items)


@router.patch("/videos")
def update_videos(payload: VideosBatchUpdateRequest, session: Session = Depends(get_session)):
    return video_service.update_videos(session, payload.updates)


@router.delete("/videos/{youtube_id}")
def delete_video(youtube_id: str, session: Session = Depends(get_session)):
    if not video_service.delete_video(session, youtube_id):
        raise HTTPException(status_code=404, detail="Video not found")
    return {"deleted": youtube_id}


@router.get("/blocked-channels")
def list_blocked_channels(session: Session = Depends(get_session)):
    return {"blocked_channels": video_service.list_blocked_channels(session)}


@router.post("/blocked-channels")
def ban_channel(payload: BanChannelRequest, session: Session = Depends(get_session)):
    return video_service.ban_channel(
        session,
        channel_id=payload.channel_id,
        channel_name=payload.channel_name,
        reason=payload.reason,
    )


@router.delete("/blocked-channels/{channel_id}")
def unban_channel(channel_id: str, session: Session = Depends(get_session)):
    return video_service.unban_channel(session, channel_id)


@router.get("/rules")
def list_rules(session: Session = Depends(get_session)):
    return {"rules": list(session.exec(select(CuratorRule)).all())}


@router.post("/rules")
def create_rule(payload: RuleCreateRequest, session: Session = Depends(get_session)):
    rule = CuratorRule(**payload.model_dump())
    session.add(rule)
    session.commit()
    session.refresh(rule)
    return rule


@router.patch("/rules/{rule_id}")
def update_rule(
    rule_id: int,
    payload: RuleUpdateRequest,
    session: Session = Depends(get_session),
):
    rule = session.get(CuratorRule, rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(rule, k, v)
    session.add(rule)
    session.commit()
    session.refresh(rule)
    return rule


@router.delete("/rules/{rule_id}")
def delete_rule(rule_id: int, session: Session = Depends(get_session)):
    rule = session.get(CuratorRule, rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    session.delete(rule)
    session.commit()
    return {"deleted": rule_id}


@router.post("/jobs/run-curator")
def trigger_curator(
    rule_id: Optional[int] = Query(default=None),
    session: Session = Depends(get_session),
):
    return curator_job.run_curator_job(session, rule_id=rule_id)


@router.get("/stats")
def get_stats(
    days: int = Query(default=7, ge=1, le=30),
    session: Session = Depends(get_session),
):
    return video_service.get_watch_stats(session, days=days)


@router.get("/settings")
def get_settings(session: Session = Depends(get_session)):
    fs = video_service.get_family_settings(session)
    return {
        "settings": fs,
        "screen_time": video_service.get_screen_time_status(session),
    }


@router.patch("/settings")
def update_settings(
    payload: FamilySettingsUpdateRequest,
    session: Session = Depends(get_session),
):
    fs = video_service.update_family_settings(session, payload.model_dump(exclude_unset=True))
    return {
        "settings": fs,
        "screen_time": video_service.get_screen_time_status(session),
    }


@router.post("/settings/grant-time")
def grant_time(payload: GrantTimeRequest, session: Session = Depends(get_session)):
    return {"screen_time": video_service.grant_extra_time(session, minutes=payload.minutes)}
