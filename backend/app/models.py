from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from sqlmodel import SQLModel, Field


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class VideoStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    BANNED = "banned"


class RuleType(str, Enum):
    CHANNEL = "channel"
    SEARCH_QUERY = "search_query"


class Category(SQLModel, table=True):
    __tablename__ = "categories"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(index=True, unique=True)
    slug: str = Field(index=True, unique=True)
    icon_emoji: str = Field(default="📺")
    sort_order: int = Field(default=0)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=utc_now)


class CuratorRule(SQLModel, table=True):
    __tablename__ = "curator_rules"

    id: Optional[int] = Field(default=None, primary_key=True)
    rule_type: RuleType
    target_value: str
    category_id: Optional[int] = Field(default=None, foreign_key="categories.id")
    min_duration_sec: int = Field(default=90)
    max_duration_sec: Optional[int] = Field(default=None)
    exclude_keywords: str = Field(default="unboxing,reaction,toy review,shorts")
    is_enabled: bool = Field(default=True)
    last_run_at: Optional[datetime] = Field(default=None)
    created_at: datetime = Field(default_factory=utc_now)


class Video(SQLModel, table=True):
    __tablename__ = "videos"

    youtube_id: str = Field(primary_key=True, max_length=32)
    title: str
    channel_id: str = Field(index=True)
    channel_name: str = Field(default="")
    duration_sec: int = Field(default=0)
    thumbnail_url: str = Field(default="")
    category_id: Optional[int] = Field(default=None, foreign_key="categories.id", index=True)
    status: VideoStatus = Field(default=VideoStatus.PENDING, index=True)
    is_favorite: bool = Field(default=False, index=True)
    curation_note: str = Field(default="")
    source_rule_id: Optional[int] = Field(default=None, foreign_key="curator_rules.id")
    published_at: Optional[datetime] = Field(default=None)
    created_at: datetime = Field(default_factory=utc_now)
    reviewed_at: Optional[datetime] = Field(default=None)


class BlockedChannel(SQLModel, table=True):
    __tablename__ = "blocked_channels"

    channel_id: str = Field(primary_key=True)
    channel_name: str = Field(default="")
    reason: str = Field(default="")
    created_at: datetime = Field(default_factory=utc_now)


class WatchLog(SQLModel, table=True):
    __tablename__ = "watch_logs"

    id: Optional[int] = Field(default=None, primary_key=True)
    youtube_id: str = Field(foreign_key="videos.youtube_id", index=True)
    watched_at: datetime = Field(default_factory=utc_now)
    watched_sec: int = Field(default=0)
    completed: bool = Field(default=False)


class FamilySettings(SQLModel, table=True):
    __tablename__ = "family_settings"

    id: int = Field(default=1, primary_key=True)
    kid_name: str = Field(default="小朋友")
    daily_limit_minutes: int = Field(default=45)
    max_episodes_per_day: int = Field(default=0)
    bedtime_enabled: bool = Field(default=False)
    bedtime_start: str = Field(default="20:30")
    bedtime_end: str = Field(default="07:00")
    extra_minutes_today: int = Field(default=0)
    extra_minutes_date: str = Field(default="")
    bedtime_override_until: Optional[datetime] = Field(default=None)
    cookies_from_browser: str = Field(default="")
    updated_at: datetime = Field(default_factory=utc_now)
