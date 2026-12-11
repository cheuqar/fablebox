"use client";

import { ScreenTimeStatus } from "@/lib/api";

interface ScreenTimeBarProps {
  screenTime: ScreenTimeStatus | null;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "早安";
  if (hour < 18) return "午安";
  return "晚安";
}

export function ScreenTimeBar({ screenTime }: ScreenTimeBarProps) {
  const kidName = screenTime?.kid_name || "小朋友";
  const hasLimit =
    screenTime &&
    screenTime.effective_limit_minutes > 0 &&
    screenTime.remaining_minutes !== null;

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm overflow-hidden flex items-center justify-center">
          <img src="/icon.png" alt="FableBox" className="w-full h-full object-cover" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-espresso-900">
            FableBox
          </h1>
          <p className="text-sm font-bold text-espresso-500">
            {getGreeting()}，{kidName}！全白名單安全節目單
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {hasLimit && (
          <div className="rounded-full bg-cream-50 border-2 border-cream-300 px-4 py-2 shadow-storybook-sm flex items-center gap-2 text-sm font-extrabold text-espresso-700 tabular-nums">
            <svg className="w-4 h-4 text-tangerine-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" strokeLinecap="round" />
            </svg>
            <span>今日仲有 {Math.ceil(screenTime.remaining_minutes || 0)} 分鐘</span>
          </div>
        )}
        {screenTime?.bedtime_enabled && (
          <div className="hidden sm:flex rounded-full bg-cream-200 border border-cream-300 px-3.5 py-2 text-xs font-bold text-espresso-500">
            睡眠休息 {screenTime.bedtime_start}
          </div>
        )}
      </div>
    </header>
  );
}
