"use client";

import { useEffect, useState } from "react";
import { ScreenTimeStatus, unlockScreenTime } from "@/lib/api";

interface SleepyLockOverlayProps {
  screenTime: ScreenTimeStatus;
  onUnlocked: (updated: ScreenTimeStatus) => void;
}

export function SleepyLockOverlay({
  screenTime,
  onUnlocked,
}: SleepyLockOverlayProps) {
  const [showPinPad, setShowPinPad] = useState(false);
  const [pin, setPin] = useState("");
  const [extraMinutes, setExtraMinutes] = useState(15);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showPinPad) {
        e.preventDefault();
        setShowPinPad(false);
        setPin("");
        setError(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showPinPad]);

  const handleDigit = (d: string) => {
    setError(null);
    if (pin.length < 8) setPin((p) => p + d);
  };

  const handleUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pin) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await unlockScreenTime(pin, extraMinutes);
      setPin("");
      setShowPinPad(false);
      onUnlocked(res.screen_time);
    } catch (err) {
      setError(err instanceof Error ? err.message : "解鎖失敗");
    } finally {
      setSubmitting(false);
    }
  };

  const isBedtime = screenTime.lock_reason === "bedtime";
  const headline = isBedtime
    ? `🌙 ${screenTime.kid_name}，電視要瞓覺喇！`
    : `👀 ${screenTime.kid_name}，今日護眼時間夠鐘喇！`;
  const subcopy = isBedtime
    ? `現在是睡眠休息時間（${screenTime.bedtime_start} – ${screenTime.bedtime_end}），明天再繼續睇故事啦。`
    : `今日已經觀看 ${Math.round(screenTime.watched_minutes_today)} 分鐘（${screenTime.episodes_today} 集），俾眼睛休息一下啦！`;

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-starlight-950 via-starlight-900 to-starlight-950 text-cream-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-lg w-full rounded-[32px] bg-starlight-800/80 border-2 border-starlight-200/25 p-8 sm:p-10 shadow-2xl space-y-6">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-starlight-200/15 border border-starlight-200/30 flex items-center justify-center text-starlight-200">
          <svg className="w-11 h-11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-starlight-200">
            {headline}
          </h1>
          <p className="text-sm sm:text-base text-cream-200/90 leading-relaxed">
            {subcopy}
          </p>
        </div>

        {!showPinPad ? (
          <button
            type="button"
            autoFocus
            onClick={() => setShowPinPad(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-starlight-200/15 hover:bg-starlight-200/25 border border-starlight-200/40 text-starlight-200 font-bold text-sm px-5 py-3 transition"
          >
            家長輸入 PIN 解鎖加時
          </button>
        ) : (
          <form onSubmit={handleUnlock} className="space-y-4 pt-2 border-t border-white/10">
            <div className="flex justify-center gap-2">
              {[15, 30, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExtraMinutes(m)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    extraMinutes === m
                      ? "bg-amber-400 text-espresso-900"
                      : "bg-starlight-900 text-cream-200 border border-white/15"
                  }`}
                >
                  +{m} 分鐘
                </button>
              ))}
            </div>

            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="輸入家長 PIN"
              autoFocus
              className="w-full rounded-2xl bg-starlight-950 border-2 border-starlight-200/30 px-4 py-3 text-center text-xl tracking-[0.35em] text-white"
            />

            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "清除", "0", "確定"].map(
                (label) => {
                  if (label === "清除") {
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setPin("")}
                        className="py-2.5 rounded-xl bg-starlight-900 hover:bg-starlight-950 text-xs font-bold text-cream-200"
                      >
                        清除
                      </button>
                    );
                  }
                  if (label === "確定") {
                    return (
                      <button
                        key={label}
                        type="submit"
                        disabled={submitting || !pin}
                        className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-espresso-900 text-sm font-extrabold disabled:opacity-50"
                      >
                        {submitting ? "..." : "解鎖"}
                      </button>
                    );
                  }
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleDigit(label)}
                      className="py-2.5 rounded-xl bg-starlight-900 hover:bg-starlight-700 text-lg font-bold text-white"
                    >
                      {label}
                    </button>
                  );
                }
              )}
            </div>

            {error && <p className="text-sm font-bold text-rose-300">{error}</p>}

            <button
              type="button"
              onClick={() => {
                setShowPinPad(false);
                setPin("");
                setError(null);
              }}
              className="text-xs text-cream-200/70 hover:text-white underline"
            >
              返回休息畫面
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
