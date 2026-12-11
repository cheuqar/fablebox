// Default to "" (same-origin) so Next.js rewrites proxy /api/* and /health to FastAPI.
// That means phones & Google TV on LAN only need the Mac's :3000 address!
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export interface TvVideo {
  youtube_id: string;
  title: string;
  channel_name: string;
  duration_sec: number;
  thumbnail_url: string;
  is_favorite?: boolean;
  category_id?: number | null;
}

export interface TvCategoryRow {
  category_id: number;
  name: string;
  icon_emoji: string;
  videos: TvVideo[];
}

export interface ScreenTimeStatus {
  locked: boolean;
  lock_reason: "bedtime" | "daily_limit" | "episode_limit" | null;
  kid_name: string;
  watched_minutes_today: number;
  watched_seconds_today: number;
  episodes_today: number;
  daily_limit_minutes: number;
  extra_minutes_today: number;
  effective_limit_minutes: number;
  remaining_minutes: number | null;
  max_episodes_per_day: number;
  bedtime_enabled: boolean;
  bedtime_start: string;
  bedtime_end: string;
  bedtime_override_active: boolean;
}

export interface TvHomeResponse {
  categories: TvCategoryRow[];
  favorites: TvVideo[];
  recent: TvVideo[];
  screen_time: ScreenTimeStatus;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  icon_emoji: string;
  sort_order: number;
  is_active: boolean;
  approved_count: number;
  pending_count: number;
}

export interface AdminVideo {
  youtube_id: string;
  title: string;
  channel_id: string;
  channel_name: string;
  duration_sec: number;
  thumbnail_url: string;
  category_id: number | null;
  status: "pending" | "approved" | "banned";
  is_favorite: boolean;
  curation_note: string;
}

export interface VideoCounts {
  pending: number;
  approved: number;
  banned: number;
}

export interface CuratorRule {
  id: number;
  rule_type: "channel" | "search_query";
  target_value: string;
  category_id: number | null;
  min_duration_sec: number;
  max_duration_sec: number | null;
  exclude_keywords: string;
  is_enabled: boolean;
  last_run_at?: string | null;
}

export interface BlockedChannel {
  channel_id: string;
  channel_name: string;
  reason: string;
  created_at: string;
}

export interface FamilySettings {
  id: number;
  kid_name: string;
  daily_limit_minutes: number;
  max_episodes_per_day: number;
  bedtime_enabled: boolean;
  bedtime_start: string;
  bedtime_end: string;
  extra_minutes_today: number;
  cookies_from_browser: string;
}

export interface WatchStats {
  days: number;
  today_minutes: number;
  episodes_today: number;
  total_minutes_period: number;
  total_episodes_period: number;
  daily_breakdown: Array<{
    date: string;
    minutes: number;
    episodes: number;
  }>;
  top_videos: Array<{
    youtube_id: string;
    title: string;
    channel_name: string;
    thumbnail_url: string;
    plays: number;
    watched_minutes: number;
  }>;
  recent_history: Array<{
    id: number;
    youtube_id: string;
    title: string;
    channel_name: string;
    watched_at: string;
    watched_sec: number;
    completed: boolean;
  }>;
  screen_time: ScreenTimeStatus;
}

export interface InspectedVideo {
  youtube_id: string;
  title: string;
  channel_id: string;
  channel_name: string;
  duration_sec: number;
  thumbnail_url: string;
  is_short: boolean;
  description: string;
  already_exists: boolean;
  existing_status: string | null;
  channel_is_blocked: boolean;
  blocked_reason: string;
}

export interface ResolvedStream {
  youtube_id: string;
  title: string;
  duration_sec: number;
  stream_url: string;
  audio_url?: string | null;
  ext: string;
  quality?: string;
  is_hls?: boolean;
}

export function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export async function fetchTvHomeFull(): Promise<TvHomeResponse> {
  const res = await fetch(`${API_BASE}/api/tv/home`, { cache: "no-store" });
  if (!res.ok) throw new Error("無法載入電視節目庫，請確認後端服務已啟動。");
  const data = await res.json();
  return {
    categories: data.categories || [],
    favorites: data.favorites || [],
    recent: data.recent || [],
    screen_time: data.screen_time,
  };
}

export async function fetchTvHome(): Promise<TvCategoryRow[]> {
  const full = await fetchTvHomeFull();
  return full.categories;
}

export async function fetchVideoStream(
  youtubeId: string,
  quality: "muxed" | "hd" = "muxed"
): Promise<ResolvedStream> {
  const res = await fetch(
    `${API_BASE}/api/tv/videos/${encodeURIComponent(youtubeId)}/stream?quality=${quality}`,
    { cache: "no-store" }
  );
  if (res.status === 423) {
    const err = await res.json().catch(() => ({}));
    const reason = err?.detail?.lock_reason;
    throw new Error(
      reason === "bedtime"
        ? "SCREEN_TIME_LOCKED:bedtime"
        : "SCREEN_TIME_LOCKED:limit"
    );
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      typeof err.detail === "string" ? err.detail : "暫時未能解析無廣告串流，請稍後再試。"
    );
  }
  return res.json();
}

export async function recordWatchLog(
  youtubeId: string,
  watchedSec: number,
  completed: boolean
): Promise<{ screen_time?: ScreenTimeStatus }> {
  const res = await fetch(`${API_BASE}/api/tv/watch-log`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      youtube_id: youtubeId,
      watched_sec: Math.max(0, Math.round(watchedSec)),
      completed,
    }),
  });
  if (!res.ok) return {};
  return res.json();
}

export async function unlockScreenTime(
  pin: string,
  extraMinutes = 15
): Promise<{ unlocked: boolean; screen_time: ScreenTimeStatus }> {
  const res = await fetch(`${API_BASE}/api/tv/screen-time/unlock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin, extra_minutes: extraMinutes }),
  });
  if (res.status === 401) throw new Error("PIN 碼不正確");
  if (!res.ok) throw new Error("解鎖失敗，請重試");
  return res.json();
}

export async function adminFetch<T>(
  path: string,
  pin: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Pin": pin,
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) throw new Error("PIN_INVALID");
  if (res.status === 429) throw new Error("嘗試次數過多，請稍等一分鐘後再試。");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      typeof err.detail === "string" ? err.detail : `API Error ${res.status}`
    );
  }
  return res.json();
}
