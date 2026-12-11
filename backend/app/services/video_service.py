import re
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy import delete, or_
from sqlmodel import Session, func, select

from app.models import (
    BlockedChannel,
    Category,
    CuratorRule,
    FamilySettings,
    Video,
    VideoStatus,
    WatchLog,
    utc_now,
)


def _make_slug(name: str) -> str:
    slug = re.sub(r"[^\w\u4e00-\u9fff-]+", "-", name.strip().lower()).strip("-")
    return slug or f"cat-{int(utc_now().timestamp())}"


def _serialize_tv_video(v: Video) -> dict[str, Any]:
    return {
        "youtube_id": v.youtube_id,
        "title": v.title,
        "channel_name": v.channel_name,
        "duration_sec": v.duration_sec,
        "thumbnail_url": v.thumbnail_url,
        "is_favorite": v.is_favorite,
        "category_id": v.category_id,
    }


def list_categories(session: Session, include_inactive: bool = False) -> list[dict[str, Any]]:
    stmt = select(Category).order_by(Category.sort_order, Category.id)
    if not include_inactive:
        stmt = stmt.where(Category.is_active == True)  # noqa: E712
    categories = session.exec(stmt).all()

    results = []
    for cat in categories:
        approved_count = session.exec(
            select(func.count(Video.youtube_id)).where(
                Video.category_id == cat.id,
                Video.status == VideoStatus.APPROVED,
            )
        ).one()
        pending_count = session.exec(
            select(func.count(Video.youtube_id)).where(
                Video.category_id == cat.id,
                Video.status == VideoStatus.PENDING,
            )
        ).one()
        results.append(
            {
                "id": cat.id,
                "name": cat.name,
                "slug": cat.slug,
                "icon_emoji": cat.icon_emoji,
                "sort_order": cat.sort_order,
                "is_active": cat.is_active,
                "approved_count": approved_count,
                "pending_count": pending_count,
            }
        )
    return results


def upsert_category(
    session: Session,
    name: str,
    icon_emoji: str = "📺",
    sort_order: int = 0,
    is_active: bool = True,
    category_id: Optional[int] = None,
) -> Category:
    cat = session.get(Category, category_id) if category_id else None
    if not cat:
        cat = session.exec(select(Category).where(Category.name == name)).first()

    if cat:
        cat.name = name
        cat.icon_emoji = icon_emoji
        cat.sort_order = sort_order
        cat.is_active = is_active
    else:
        cat = Category(
            name=name,
            slug=_make_slug(name),
            icon_emoji=icon_emoji,
            sort_order=sort_order,
            is_active=is_active,
        )
        session.add(cat)

    session.commit()
    session.refresh(cat)
    return cat


def reorder_categories(session: Session, ordered_ids: list[int]) -> list[dict[str, Any]]:
    ordered_set = set(ordered_ids)
    for idx, cid in enumerate(ordered_ids, start=1):
        cat = session.get(Category, cid)
        if cat:
            cat.sort_order = idx
    next_order = len(ordered_ids) + 1
    remaining = session.exec(
        select(Category).order_by(Category.sort_order, Category.id)
    ).all()
    for cat in remaining:
        if cat.id not in ordered_set:
            cat.sort_order = next_order
            next_order += 1
    session.commit()
    return list_categories(session, include_inactive=True)


def delete_category(session: Session, category_id: int) -> dict[str, Any]:
    cat = session.get(Category, category_id)
    if not cat:
        raise ValueError(f"Category {category_id} not found")

    videos = session.exec(select(Video).where(Video.category_id == category_id)).all()
    for v in videos:
        v.category_id = None

    rules = session.exec(select(CuratorRule).where(CuratorRule.category_id == category_id)).all()
    for r in rules:
        r.category_id = None

    session.delete(cat)
    session.commit()
    return {"deleted_id": category_id, "detached_videos": len(videos), "detached_rules": len(rules)}


def merge_categories(
    session: Session,
    source_category_ids: list[int],
    target_category_id: int,
) -> dict[str, Any]:
    target = session.get(Category, target_category_id)
    if not target:
        raise ValueError(f"Target category {target_category_id} not found")

    source_ids = [cid for cid in source_category_ids if cid != target_category_id]
    if not source_ids:
        return {"moved_videos": 0, "moved_rules": 0, "deleted_categories": 0}

    videos = session.exec(select(Video).where(Video.category_id.in_(source_ids))).all()
    for v in videos:
        v.category_id = target_category_id

    rules = session.exec(select(CuratorRule).where(CuratorRule.category_id.in_(source_ids))).all()
    for r in rules:
        r.category_id = target_category_id

    deleted_count = 0
    for cid in source_ids:
        src = session.get(Category, cid)
        if src:
            session.delete(src)
            deleted_count += 1

    session.commit()
    return {
        "target_category": target.name,
        "moved_videos": len(videos),
        "moved_rules": len(rules),
        "deleted_categories": deleted_count,
    }


def list_videos(
    session: Session,
    status: Optional[VideoStatus] = None,
    category_id: Optional[int] = None,
    limit: int = 50,
    offset: int = 0,
    q: Optional[str] = None,
    favorite_only: bool = False,
) -> list[Video]:
    stmt = select(Video).order_by(Video.created_at.desc())
    if status is not None:
        stmt = stmt.where(Video.status == status)
    if category_id is not None:
        stmt = stmt.where(Video.category_id == category_id)
    if favorite_only:
        stmt = stmt.where(Video.is_favorite == True)  # noqa: E712
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Video.title.ilike(pattern),
                Video.channel_name.ilike(pattern),
                Video.curation_note.ilike(pattern),
            )
        )
    stmt = stmt.offset(offset).limit(limit)
    return list(session.exec(stmt).all())


def get_video_counts(session: Session) -> dict[str, int]:
    counts: dict[str, int] = {
        VideoStatus.PENDING.value: 0,
        VideoStatus.APPROVED.value: 0,
        VideoStatus.BANNED.value: 0,
    }
    for st in VideoStatus:
        counts[st.value] = session.exec(
            select(func.count(Video.youtube_id)).where(Video.status == st)
        ).one()
    return counts


def add_curated_videos(session: Session, items: list[dict[str, Any]]) -> dict[str, Any]:
    blocked_ids = set(session.exec(select(BlockedChannel.channel_id)).all())

    added: list[str] = []
    skipped_banned: list[str] = []
    skipped_existing: list[str] = []

    for item in items:
        yt_id = item["youtube_id"].strip()
        channel_id = item.get("channel_id", "").strip()

        if channel_id and channel_id in blocked_ids:
            skipped_banned.append(yt_id)
            continue

        existing = session.get(Video, yt_id)
        if existing:
            if existing.status == VideoStatus.BANNED:
                skipped_banned.append(yt_id)
            else:
                skipped_existing.append(yt_id)
            continue

        status_val = VideoStatus(item.get("status", VideoStatus.PENDING.value))
        thumb = item.get("thumbnail_url") or f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg"
        video = Video(
            youtube_id=yt_id,
            title=item["title"].strip(),
            channel_id=channel_id or "unknown",
            channel_name=item.get("channel_name", ""),
            duration_sec=int(item.get("duration_sec", 0)),
            thumbnail_url=thumb,
            category_id=item.get("category_id"),
            status=status_val,
            is_favorite=bool(item.get("is_favorite", False)),
            curation_note=item.get("curation_note", ""),
            source_rule_id=item.get("source_rule_id"),
            reviewed_at=utc_now() if status_val != VideoStatus.PENDING else None,
        )
        session.add(video)
        added.append(yt_id)

    session.commit()
    return {
        "added_count": len(added),
        "added_ids": added,
        "skipped_banned": skipped_banned,
        "skipped_existing": skipped_existing,
    }


def update_videos(session: Session, updates: list[dict[str, Any]]) -> dict[str, Any]:
    updated_ids: list[str] = []
    not_found: list[str] = []

    for upd in updates:
        yt_id = upd["youtube_id"].strip()
        video = session.get(Video, yt_id)
        if not video:
            not_found.append(yt_id)
            continue

        if "status" in upd and upd["status"] is not None:
            video.status = VideoStatus(upd["status"])
            video.reviewed_at = utc_now()
        if "category_id" in upd:
            video.category_id = upd["category_id"]
        if "title" in upd and upd["title"]:
            video.title = upd["title"].strip()
        if "curation_note" in upd and upd["curation_note"] is not None:
            video.curation_note = upd["curation_note"]
        if "is_favorite" in upd and upd["is_favorite"] is not None:
            video.is_favorite = bool(upd["is_favorite"])
        updated_ids.append(yt_id)

    session.commit()
    return {"updated_count": len(updated_ids), "updated_ids": updated_ids, "not_found": not_found}


def delete_video(session: Session, youtube_id: str) -> bool:
    video = session.get(Video, youtube_id)
    if not video:
        return False
    session.exec(delete(WatchLog).where(WatchLog.youtube_id == youtube_id))
    session.delete(video)
    session.commit()
    return True


def ban_channel(
    session: Session,
    channel_id: str,
    channel_name: str = "",
    reason: str = "",
) -> dict[str, Any]:
    blocked = session.get(BlockedChannel, channel_id)
    if not blocked:
        blocked = BlockedChannel(channel_id=channel_id, channel_name=channel_name, reason=reason)
        session.add(blocked)
    else:
        if channel_name:
            blocked.channel_name = channel_name
        if reason:
            blocked.reason = reason

    videos = session.exec(select(Video).where(Video.channel_id == channel_id)).all()
    for v in videos:
        v.status = VideoStatus.BANNED
        v.reviewed_at = utc_now()

    session.commit()
    return {"channel_id": channel_id, "banned_existing_videos": len(videos)}


def list_blocked_channels(session: Session) -> list[BlockedChannel]:
    return list(session.exec(select(BlockedChannel).order_by(BlockedChannel.created_at.desc())).all())


def unban_channel(session: Session, channel_id: str) -> dict[str, Any]:
    blocked = session.get(BlockedChannel, channel_id)
    if not blocked:
        return {"channel_id": channel_id, "removed": False}
    session.delete(blocked)
    session.commit()
    return {"channel_id": channel_id, "removed": True}


def get_family_settings(session: Session) -> FamilySettings:
    fs = session.get(FamilySettings, 1)
    if not fs:
        fs = FamilySettings(id=1)
        session.add(fs)
        session.commit()
        session.refresh(fs)
    return fs


def update_family_settings(session: Session, updates: dict[str, Any]) -> FamilySettings:
    fs = get_family_settings(session)
    allowed_fields = {
        "kid_name",
        "daily_limit_minutes",
        "max_episodes_per_day",
        "bedtime_enabled",
        "bedtime_start",
        "bedtime_end",
        "cookies_from_browser",
    }
    for key, val in updates.items():
        if key in allowed_fields and val is not None:
            setattr(fs, key, val)
    fs.updated_at = utc_now()
    session.add(fs)
    session.commit()
    session.refresh(fs)
    return fs


def _parse_hhmm(value: str, fallback_hour: int, fallback_min: int) -> int:
    try:
        parts = value.strip().split(":")
        h = int(parts[0])
        m = int(parts[1]) if len(parts) > 1 else 0
        if 0 <= h <= 23 and 0 <= m <= 59:
            return h * 60 + m
    except Exception:
        pass
    return fallback_hour * 60 + fallback_min


def _is_in_bedtime(now_local: datetime, start_str: str, end_str: str) -> bool:
    cur_mins = now_local.hour * 60 + now_local.minute
    start_mins = _parse_hhmm(start_str, 20, 30)
    end_mins = _parse_hhmm(end_str, 7, 0)
    if start_mins == end_mins:
        return False
    if start_mins < end_mins:
        return start_mins <= cur_mins < end_mins
    # Overnight window (e.g. 20:30 -> 07:00)
    return cur_mins >= start_mins or cur_mins < end_mins


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def get_screen_time_status(
    session: Session,
    now_local: Optional[datetime] = None,
) -> dict[str, Any]:
    fs = get_family_settings(session)
    local_now = now_local or datetime.now().astimezone()
    if local_now.tzinfo is None:
        local_now = local_now.replace(tzinfo=datetime.now().astimezone().tzinfo)

    today_str = local_now.strftime("%Y-%m-%d")
    start_of_day_local = local_now.replace(hour=0, minute=0, second=0, microsecond=0)
    start_of_day_utc = start_of_day_local.astimezone(timezone.utc)

    # Reset stale extra minutes from prior days
    extra_today = fs.extra_minutes_today if fs.extra_minutes_date == today_str else 0

    today_logs = session.exec(
        select(WatchLog).where(WatchLog.watched_at >= start_of_day_utc)
    ).all()
    watched_seconds_today = sum(max(0, int(w.watched_sec or 0)) for w in today_logs)
    watched_minutes_today = round(watched_seconds_today / 60, 1)
    episodes_today = len(today_logs)

    now_utc = utc_now()
    bedtime_override_active = bool(
        fs.bedtime_override_until and _as_utc(fs.bedtime_override_until) > now_utc
    )

    in_bedtime = (
        fs.bedtime_enabled
        and not bedtime_override_active
        and _is_in_bedtime(local_now, fs.bedtime_start, fs.bedtime_end)
    )

    effective_limit_minutes = (
        max(0, fs.daily_limit_minutes + extra_today) if fs.daily_limit_minutes > 0 else 0
    )
    remaining_minutes: Optional[float] = None
    limit_exceeded = False
    if effective_limit_minutes > 0:
        remaining_minutes = round(max(0.0, effective_limit_minutes - watched_minutes_today), 1)
        limit_exceeded = watched_seconds_today >= effective_limit_minutes * 60

    episode_limit_exceeded = (
        fs.max_episodes_per_day > 0 and episodes_today >= fs.max_episodes_per_day
    )

    lock_reason: Optional[str] = None
    if in_bedtime:
        lock_reason = "bedtime"
    elif limit_exceeded:
        lock_reason = "daily_limit"
    elif episode_limit_exceeded:
        lock_reason = "episode_limit"

    return {
        "locked": lock_reason is not None,
        "lock_reason": lock_reason,
        "kid_name": fs.kid_name,
        "watched_minutes_today": watched_minutes_today,
        "watched_seconds_today": watched_seconds_today,
        "episodes_today": episodes_today,
        "daily_limit_minutes": fs.daily_limit_minutes,
        "extra_minutes_today": extra_today,
        "effective_limit_minutes": effective_limit_minutes,
        "remaining_minutes": remaining_minutes,
        "max_episodes_per_day": fs.max_episodes_per_day,
        "bedtime_enabled": fs.bedtime_enabled,
        "bedtime_start": fs.bedtime_start,
        "bedtime_end": fs.bedtime_end,
        "bedtime_override_active": bedtime_override_active,
    }


def grant_extra_time(session: Session, minutes: int = 15) -> dict[str, Any]:
    fs = get_family_settings(session)
    minutes = max(1, min(240, int(minutes)))
    local_now = datetime.now().astimezone()
    today_str = local_now.strftime("%Y-%m-%d")

    if fs.extra_minutes_date != today_str:
        fs.extra_minutes_today = minutes
        fs.extra_minutes_date = today_str
    else:
        fs.extra_minutes_today += minutes

    if fs.bedtime_enabled and _is_in_bedtime(local_now, fs.bedtime_start, fs.bedtime_end):
        fs.bedtime_override_until = utc_now() + timedelta(minutes=minutes)

    fs.updated_at = utc_now()
    session.add(fs)
    session.commit()
    session.refresh(fs)
    return get_screen_time_status(session)


def get_tv_home(session: Session) -> list[dict[str, Any]]:
    categories = session.exec(
        select(Category)
        .where(Category.is_active == True)  # noqa: E712
        .order_by(Category.sort_order, Category.id)
    ).all()

    home_rows = []
    for cat in categories:
        videos = session.exec(
            select(Video)
            .where(Video.category_id == cat.id, Video.status == VideoStatus.APPROVED)
            .order_by(Video.reviewed_at.desc(), Video.created_at.desc())
        ).all()
        if videos:
            home_rows.append(
                {
                    "category_id": cat.id,
                    "name": cat.name,
                    "icon_emoji": cat.icon_emoji,
                    "videos": [_serialize_tv_video(v) for v in videos],
                }
            )
    return home_rows


def get_tv_home_full(session: Session) -> dict[str, Any]:
    categories = get_tv_home(session)

    fav_videos = session.exec(
        select(Video)
        .where(Video.status == VideoStatus.APPROVED, Video.is_favorite == True)  # noqa: E712
        .order_by(Video.reviewed_at.desc(), Video.created_at.desc())
        .limit(12)
    ).all()
    favorites = [_serialize_tv_video(v) for v in fav_videos]

    recent_logs = session.exec(
        select(WatchLog).order_by(WatchLog.watched_at.desc()).limit(40)
    ).all()
    seen_ids: set[str] = set()
    recent: list[dict[str, Any]] = []
    for log in recent_logs:
        if log.youtube_id in seen_ids:
            continue
        vid = session.get(Video, log.youtube_id)
        if vid and vid.status == VideoStatus.APPROVED:
            seen_ids.add(vid.youtube_id)
            recent.append(_serialize_tv_video(vid))
            if len(recent) >= 8:
                break

    return {
        "categories": categories,
        "favorites": favorites,
        "recent": recent,
        "screen_time": get_screen_time_status(session),
    }


def log_watch(
    session: Session,
    youtube_id: str,
    completed: bool = False,
    watched_sec: int = 0,
) -> WatchLog:
    entry = WatchLog(
        youtube_id=youtube_id,
        completed=completed,
        watched_sec=max(0, int(watched_sec)),
    )
    session.add(entry)
    session.commit()
    session.refresh(entry)
    return entry


def get_watch_stats(session: Session, days: int = 7) -> dict[str, Any]:
    days = max(1, min(30, int(days)))
    local_tz = datetime.now().astimezone().tzinfo
    local_now = datetime.now().astimezone()
    start_local = (local_now - timedelta(days=days - 1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    start_utc = start_local.astimezone(timezone.utc)

    logs = session.exec(
        select(WatchLog)
        .where(WatchLog.watched_at >= start_utc)
        .order_by(WatchLog.watched_at.desc())
    ).all()

    day_buckets: dict[str, dict[str, Any]] = {}
    for offset in range(days):
        d = (start_local + timedelta(days=offset)).strftime("%Y-%m-%d")
        day_buckets[d] = {"date": d, "seconds": 0, "minutes": 0.0, "episodes": 0}

    video_agg: dict[str, dict[str, Any]] = {}
    total_sec = 0
    for log in logs:
        dt_utc = _as_utc(log.watched_at)
        d_key = dt_utc.astimezone(local_tz).strftime("%Y-%m-%d")
        sec = max(0, int(log.watched_sec or 0))
        total_sec += sec
        if d_key in day_buckets:
            day_buckets[d_key]["seconds"] += sec
            day_buckets[d_key]["episodes"] += 1

        if log.youtube_id not in video_agg:
            video_agg[log.youtube_id] = {"youtube_id": log.youtube_id, "plays": 0, "watched_sec": 0}
        video_agg[log.youtube_id]["plays"] += 1
        video_agg[log.youtube_id]["watched_sec"] += sec

    daily_breakdown = []
    for item in day_buckets.values():
        daily_breakdown.append(
            {
                "date": item["date"],
                "minutes": round(item["seconds"] / 60, 1),
                "episodes": item["episodes"],
            }
        )

    top_sorted = sorted(
        video_agg.values(), key=lambda x: (x["plays"], x["watched_sec"]), reverse=True
    )[:8]
    top_videos = []
    for item in top_sorted:
        vid = session.get(Video, item["youtube_id"])
        top_videos.append(
            {
                "youtube_id": item["youtube_id"],
                "title": vid.title if vid else item["youtube_id"],
                "channel_name": vid.channel_name if vid else "",
                "thumbnail_url": vid.thumbnail_url
                if vid
                else f"https://i.ytimg.com/vi/{item['youtube_id']}/hqdefault.jpg",
                "plays": item["plays"],
                "watched_minutes": round(item["watched_sec"] / 60, 1),
            }
        )

    recent_history = []
    for log in logs[:20]:
        vid = session.get(Video, log.youtube_id)
        recent_history.append(
            {
                "id": log.id,
                "youtube_id": log.youtube_id,
                "title": vid.title if vid else log.youtube_id,
                "channel_name": vid.channel_name if vid else "",
                "watched_at": _as_utc(log.watched_at).isoformat(),
                "watched_sec": log.watched_sec,
                "completed": log.completed,
            }
        )

    screen_time = get_screen_time_status(session)
    return {
        "days": days,
        "today_minutes": screen_time["watched_minutes_today"],
        "episodes_today": screen_time["episodes_today"],
        "total_minutes_period": round(total_sec / 60, 1),
        "total_episodes_period": len(logs),
        "daily_breakdown": daily_breakdown,
        "top_videos": top_videos,
        "recent_history": recent_history,
        "screen_time": screen_time,
    }
