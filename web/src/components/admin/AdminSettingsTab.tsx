"use client";

import { useEffect, useState } from "react";
import { adminFetch, FamilySettings } from "@/lib/api";

interface AdminSettingsTabProps {
  settings: FamilySettings | null;
  pin: string;
  onSaved: () => void;
  onMessage: (msg: string) => void;
}

export function AdminSettingsTab({
  settings,
  pin,
  onSaved,
  onMessage,
}: AdminSettingsTabProps) {
  const [kidName, setKidName] = useState("小朋友");
  const [dailyLimit, setDailyLimit] = useState(45);
  const [maxEpisodes, setMaxEpisodes] = useState(0);
  const [bedtimeEnabled, setBedtimeEnabled] = useState(false);
  const [bedtimeStart, setBedtimeStart] = useState("20:30");
  const [bedtimeEnd, setBedtimeEnd] = useState("07:00");
  const [cookiesBrowser, setCookiesBrowser] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setKidName(settings.kid_name);
    setDailyLimit(settings.daily_limit_minutes);
    setMaxEpisodes(settings.max_episodes_per_day);
    setBedtimeEnabled(settings.bedtime_enabled);
    setBedtimeStart(settings.bedtime_start);
    setBedtimeEnd(settings.bedtime_end);
    setCookiesBrowser(settings.cookies_from_browser || "");
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch("/api/admin/settings", pin, {
        method: "PATCH",
        body: JSON.stringify({
          kid_name: kidName.trim() || "小朋友",
          daily_limit_minutes: Number(dailyLimit),
          max_episodes_per_day: Number(maxEpisodes),
          bedtime_enabled: bedtimeEnabled,
          bedtime_start: bedtimeStart,
          bedtime_end: bedtimeEnd,
          cookies_from_browser: cookiesBrowser,
        }),
      });
      onMessage("家庭護眼與系統設定已儲存");
      onSaved();
    } catch (err) {
      onMessage(err instanceof Error ? err.message : "儲存失敗");
    } finally {
      setSaving(false);
    }
  };

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        "kids-tv-curator": {
          command: "/你的路徑/kids-tv-curator/backend/.venv/bin/python",
          args: ["-m", "app.mcp_server"],
          cwd: "/你的路徑/kids-tv-curator/backend",
        },
      },
    },
    null,
    2
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-6 space-y-5"
      >
        <h2 className="text-lg font-extrabold">護眼時長與睡眠時間鎖定</h2>

        <label className="block space-y-1.5 text-sm font-bold">
          <span>小朋友暱稱（顯示於電視首頁問候語）</span>
          <input
            value={kidName}
            onChange={(e) => setKidName(e.target.value)}
            className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3.5 py-2.5 text-sm"
          />
        </label>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm font-bold">
            <span>每日觀看時長上限（分鐘，0 代表不限）</span>
            <span className="text-tangerine-700 tabular-nums">{dailyLimit} 分鐘</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {[0, 20, 30, 45, 60, 90].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDailyLimit(m)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                  dailyLimit === m
                    ? "bg-tangerine-600 text-white border-tangerine-600"
                    : "bg-cream-50 text-espresso-700 border-cream-300"
                }`}
              >
                {m === 0 ? "不限制" : `${m} 分鐘`}
              </button>
            ))}
          </div>
          <input
            type="number"
            min={0}
            max={480}
            value={dailyLimit}
            onChange={(e) => setDailyLimit(Number(e.target.value))}
            className="w-36 rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm tabular-nums"
          />
        </div>

        <label className="block space-y-1.5 text-sm font-bold">
          <span>每日最多播放集數（0 代表不限）</span>
          <input
            type="number"
            min={0}
            max={100}
            value={maxEpisodes}
            onChange={(e) => setMaxEpisodes(Number(e.target.value))}
            className="w-36 rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm tabular-nums"
          />
        </label>

        <div className="rounded-xl bg-cream-50 border border-cream-300 p-4 space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="font-extrabold text-sm">啟用睡眠時間自動鎖定（🌙 星星晚安畫面）</span>
            <input
              type="checkbox"
              checked={bedtimeEnabled}
              onChange={(e) => setBedtimeEnabled(e.target.checked)}
              className="w-5 h-5 accent-tangerine-600"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-bold text-espresso-500 space-y-1">
              <span>開始睡眠鎖定</span>
              <input
                type="time"
                value={bedtimeStart}
                onChange={(e) => setBedtimeStart(e.target.value)}
                className="w-full rounded-xl bg-white border border-cream-300 px-3 py-2 text-sm text-espresso-900"
              />
            </label>
            <label className="block text-xs font-bold text-espresso-500 space-y-1">
              <span>翌晨解鎖時間</span>
              <input
                type="time"
                value={bedtimeEnd}
                onChange={(e) => setBedtimeEnd(e.target.value)}
                className="w-full rounded-xl bg-white border border-cream-300 px-3 py-2 text-sm text-espresso-900"
              />
            </label>
          </div>
        </div>

        <label className="block space-y-1.5 text-sm font-bold">
          <span>yt-dlp 瀏覽器 Cookie（若住宅 IP 偶遇 YouTube 驗證可選用）</span>
          <select
            value={cookiesBrowser}
            onChange={(e) => setCookiesBrowser(e.target.value)}
            className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2.5 text-sm"
          >
            <option value="">不使用（預設）</option>
            <option value="chrome">Google Chrome</option>
            <option value="safari">Safari</option>
            <option value="edge">Microsoft Edge</option>
            <option value="firefox">Firefox</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-sm font-extrabold disabled:opacity-50"
        >
          {saving ? "儲存中..." : "儲存家庭設定"}
        </button>
      </form>

      <div className="lg:col-span-5 rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-6 space-y-4">
        <h2 className="text-lg font-extrabold">AI 助理 MCP 連線設定</h2>
        <p className="text-sm text-espresso-500 leading-relaxed">
          將以下設定貼入 Claude Desktop 或 Gemini CLI 的 MCP 設定檔，即可直接叫 AI 按{" "}
          <code className="px-1.5 py-0.5 rounded bg-cream-200 text-xs font-mono">
            curation://policy
          </code>{" "}
          上網搜片、避開黑名單、審核與查詢統計。
        </p>

        <pre className="rounded-xl bg-espresso-900 text-cream-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
          {mcpSnippet}
        </pre>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(mcpSnippet);
            onMessage("已複製 MCP 設定 JSON 到剪貼簿");
          }}
          className="px-4 py-2 rounded-xl bg-cream-200 hover:bg-cream-300 text-espresso-900 text-xs font-extrabold"
        >
          複製 MCP JSON 設定
        </button>
      </div>
    </div>
  );
}
