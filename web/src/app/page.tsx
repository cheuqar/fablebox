"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_BASE, fetchTvHomeFull } from "@/lib/api";

export default function LandingPage() {
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const [categoryCount, setCategoryCount] = useState(0);
  const [videoCount, setVideoCount] = useState(0);

  useEffect(() => {
    fetch(`${API_BASE}/health`, { cache: "no-store" })
      .then((r) => setBackendOk(r.ok))
      .catch(() => setBackendOk(false));

    fetchTvHomeFull()
      .then((data) => {
        setCategoryCount(data.categories.length);
        const total = data.categories.reduce((acc, c) => acc + c.videos.length, 0);
        setVideoCount(total);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-10 bg-gradient-to-b from-cream-100 via-cream-50 to-cream-200 text-espresso-900">
      <div className="max-w-3xl w-full space-y-8">
        <div className="text-center space-y-4">
          <div className="w-24 h-24 mx-auto rounded-3xl bg-white border-2 border-cream-300 shadow-storybook overflow-hidden flex items-center justify-center">
            <img src="/icon.png" alt="FableBox" className="w-full h-full object-cover" />
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-espresso-900">
            FableBox
          </h1>
          <p className="text-espresso-500 text-base sm:text-lg max-w-xl mx-auto leading-relaxed font-semibold">
            全白名單兒童 YouTube 故事書播放系統 — 零演算法推薦、零廣告、護眼時間鎖定，並支援 AI MCP 智慧策展。
          </p>

          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-white border-2 border-cream-300 px-4 py-1.5 text-xs font-bold shadow-storybook-sm">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                backendOk === true
                  ? "bg-emerald-500"
                  : backendOk === false
                  ? "bg-rose-500"
                  : "bg-amber-400"
              }`}
            />
            <span>
              {backendOk === true
                ? `家庭後端已連線 · ${categoryCount} 個電視分類 · ${videoCount} 條已批准安全影片`
                : backendOk === false
                ? "未偵測到家庭後端（請執行 ./scripts/dev.sh）"
                : "正在檢查家庭後端狀態..."}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Link
            href="/tv"
            className="group rounded-[28px] bg-amber-400 hover:bg-amber-300 border-2 border-tangerine-600/30 p-8 text-left shadow-storybook transition-transform hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 flex items-center justify-center text-tangerine-700 mb-4">
              <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            </div>
            <h2 className="text-2xl font-extrabold text-espresso-900 mb-2">
              兒童電視模式 (/tv)
            </h2>
            <p className="text-espresso-700 text-sm font-semibold leading-relaxed">
              專為 Google TV 遙控器方向鍵（D-pad）設計的繪本風全白名單節目單，附帶睡眠鎖定與護眼計時。
            </p>
          </Link>

          <Link
            href="/admin"
            className="group rounded-[28px] bg-white hover:bg-cream-50 border-2 border-cream-300 p-8 text-left shadow-storybook transition-transform hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-cream-200 flex items-center justify-center text-espresso-700 mb-4">
              <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="M12 3l7 4v5c0 4.5-3 8.2-7 9-4-.8-7-4.5-7-9V7l7-4z" strokeLinejoin="round" />
                <path d="M9.5 12l1.8 1.8 3.7-3.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 className="text-2xl font-extrabold text-espresso-900 mb-2">
              家長控制中心 (/admin)
            </h2>
            <p className="text-espresso-500 text-sm font-semibold leading-relaxed">
              貼上 YouTube 連結即加片、線上預覽審核、觀看時間統計、頻道黑名單與每日螢幕時間設定。
            </p>
          </Link>
        </div>
      </div>
    </main>
  );
}
