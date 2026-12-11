"use client";

import { useEffect, useRef, useState } from "react";

interface TvWebPlayerProps {
  title: string;
  streamUrl: string;
  youtubeId: string;
  onClose: (watchedSec: number, completed: boolean) => void;
}

export function TvWebPlayer({
  title,
  streamUrl,
  onClose,
}: TvWebPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const closedRef = useRef(false);
  const [osd, setOsd] = useState<string | null>(null);

  const triggerExit = (completed: boolean) => {
    if (closedRef.current) return;
    closedRef.current = true;
    const elapsed = Math.round((Date.now() - startedAtRef.current) / 1000);
    const pos = Math.round(videoRef.current?.currentTime || 0);
    onClose(Math.max(elapsed, pos), completed);
  };

  useEffect(() => {
    if (!osd) return;
    const t = setTimeout(() => setOsd(null), 1200);
    return () => clearTimeout(t);
  }, [osd]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = videoRef.current;
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        triggerExit(false);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!el) return;
        if (el.paused) {
          el.play().catch(() => {});
          setOsd("▶ 繼續播放");
        } else {
          el.pause();
          setOsd("⏸ 已暫停");
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (!el) return;
        el.currentTime = Math.min(el.duration || el.currentTime + 10, el.currentTime + 10);
        setOsd("⏩ +10 秒");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (!el) return;
        el.currentTime = Math.max(0, el.currentTime - 10);
        setOsd("⏪ -10 秒");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 bg-espresso-900/95 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-3 py-1 rounded-full bg-amber-400 text-espresso-900 text-xs font-extrabold">
            無廣告播放中
          </span>
          <h3 className="text-lg font-extrabold truncate">{title}</h3>
        </div>
        <button
          type="button"
          onClick={() => triggerExit(false)}
          className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-bold flex-shrink-0"
        >
          返回節目單 (ESC)
        </button>
      </div>

      <div className="relative flex-1 flex items-center justify-center bg-black">
        <video
          ref={videoRef}
          src={streamUrl}
          controls
          autoPlay
          playsInline
          onEnded={() => triggerExit(true)}
          className="max-h-full max-w-full w-full"
        />

        {osd && (
          <div className="pointer-events-none absolute top-8 left-1/2 -translate-x-1/2 rounded-full bg-espresso-900/90 border border-amber-300/40 px-5 py-2 text-base font-extrabold text-amber-200 shadow-lg">
            {osd}
          </div>
        )}
      </div>
    </div>
  );
}
