"use client";

import { useState } from "react";
import { adminFetch, WatchStats } from "@/lib/api";

interface AdminInsightsTabProps {
  stats: WatchStats | null;
  pin: string;
  onRefresh: () => void;
  onMessage: (msg: string) => void;
}

export function AdminInsightsTab({
  stats,
  pin,
  onRefresh,
  onMessage,
}: AdminInsightsTabProps) {
  const [granting, setGranting] = useState(false);

  if (!stats) {
    return (
      <div className="rounded-2xl bg-white border-2 border-cream-300 p-10 text-center text-espresso-500 font-semibold">
        正在載入觀看統計...
      </div>
    );
  }

  const st = stats.screen_time;
  const maxDailyMin = Math.max(10, ...stats.daily_breakdown.map((d) => d.minutes));
  const limitPct =
    st.effective_limit_minutes > 0
      ? Math.min(100, Math.round((st.watched_minutes_today / st.effective_limit_minutes) * 100))
      : 0;

  const handleGrant = async (minutes: number) => {
    setGranting(true);
    try {
      await adminFetch("/api/admin/settings/grant-time", pin, {
        method: "POST",
        body: JSON.stringify({ minutes }),
      });
      onMessage(`已為 ${st.kid_name} 今日加時 +${minutes} 分鐘`);
      onRefresh();
    } catch (err) {
      onMessage(err instanceof Error ? err.message : "加時失敗");
    } finally {
      setGranting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Today Quota & Quick Grant */}
      <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-espresso-900">
              {st.kid_name} 今日螢幕時間
            </h2>
            <p className="text-sm font-semibold text-espresso-500 mt-0.5 tabular-nums">
              已觀看 {st.watched_minutes_today} 分鐘（{st.episodes_today} 集）
              {st.effective_limit_minutes > 0
                ? ` / 今日上限 ${st.effective_limit_minutes} 分鐘`
                : " · 未設每日分鐘上限"}
              {st.locked && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
                  目前鎖定中（{st.lock_reason}）
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={granting}
              onClick={() => handleGrant(15)}
              className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-tangerine-700 text-xs font-extrabold"
            >
              +15 分鐘
            </button>
            <button
              type="button"
              disabled={granting}
              onClick={() => handleGrant(30)}
              className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-tangerine-700 text-xs font-extrabold"
            >
              +30 分鐘
            </button>
          </div>
        </div>

        {st.effective_limit_minutes > 0 && (
          <div className="w-full h-3.5 rounded-full bg-cream-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                limitPct >= 100 ? "bg-rose-500" : "bg-tangerine-500"
              }`}
              style={{ width: `${limitPct}%` }}
            />
          </div>
        )}
      </div>

      {/* 7-day SVG Bar Chart + Top Videos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base">最近 {stats.days} 天觀看分鐘數</h3>
            <span className="text-xs font-bold text-espresso-500 tabular-nums">
              合計 {stats.total_minutes_period} 分鐘 · {stats.total_episodes_period} 集
            </span>
          </div>

          <div className="h-44 flex items-end gap-2 pt-4">
            {stats.daily_breakdown.map((day) => {
              const heightPct = Math.max(4, Math.round((day.minutes / maxDailyMin) * 100));
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-espresso-500 tabular-nums">
                    {day.minutes > 0 ? `${day.minutes}m` : "0"}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-xl bg-amber-400 border border-tangerine-500/40 transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.date}: ${day.minutes} 分鐘 (${day.episodes} 集)`}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-espresso-500 tabular-nums">
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-3">
          <h3 className="font-extrabold text-base">小朋友最常睇節目</h3>
          {stats.top_videos.length === 0 ? (
            <p className="text-sm text-espresso-500 py-8 text-center">
              暫未有播放紀錄，小朋友喺 /tv 睇完片就會自動統計。
            </p>
          ) : (
            <ul className="space-y-2.5">
              {stats.top_videos.map((v) => (
                <li
                  key={v.youtube_id}
                  className="flex items-center gap-3 rounded-xl bg-cream-50 border border-cream-300 p-2.5"
                >
                  <img
                    src={v.thumbnail_url}
                    alt={v.title}
                    className="w-20 aspect-video rounded-lg object-cover bg-cream-200 flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate">{v.title}</div>
                    <div className="text-xs text-espresso-500 truncate">
                      {v.channel_name}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 tabular-nums">
                    <div className="text-xs font-extrabold text-tangerine-700">
                      {v.plays} 次
                    </div>
                    <div className="text-[11px] text-espresso-500">
                      {v.watched_minutes} 分鐘
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent watch log */}
      <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-3">
        <h3 className="font-extrabold text-base">最近播放紀錄</h3>
        {stats.recent_history.length === 0 ? (
          <p className="text-sm text-espresso-500 py-4">暫無紀錄</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-espresso-500 border-b border-cream-200">
                <tr>
                  <th className="py-2 pr-3">影片標題</th>
                  <th className="py-2 pr-3">頻道</th>
                  <th className="py-2 pr-3">觀看時長</th>
                  <th className="py-2">狀態</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {stats.recent_history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-3 font-bold max-w-xs truncate">{h.title}</td>
                    <td className="py-2.5 pr-3 text-xs text-espresso-500">{h.channel_name}</td>
                    <td className="py-2.5 pr-3 text-xs tabular-nums">
                      {Math.round(h.watched_sec / 60)}m {h.watched_sec % 60}s
                    </td>
                    <td className="py-2.5 text-xs">
                      {h.completed ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          完整睇完
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-cream-200 text-espresso-700 font-semibold">
                          中途離開
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
