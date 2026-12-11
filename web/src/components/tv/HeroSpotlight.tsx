"use client";

import { TvVideo, formatDuration } from "@/lib/api";

interface HeroSpotlightProps {
  video: TvVideo;
  categoryLabel: string;
  isResolving: boolean;
  onPlay: () => void;
}

export function HeroSpotlight({
  video,
  categoryLabel,
  isResolving,
  onPlay,
}: HeroSpotlightProps) {
  return (
    <section
      aria-label="精選節目焦點"
      className="relative mb-8 rounded-[28px] bg-cream-50 border-2 border-cream-300 shadow-storybook overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 items-center">
        <div className="md:col-span-5 relative aspect-video md:aspect-[16/10] bg-cream-200 overflow-hidden">
          <img
            src={video.thumbnail_url}
            alt={video.title}
            className="w-full h-full object-cover transition-transform duration-300"
          />
          {video.duration_sec > 0 && (
            <span className="absolute bottom-3 right-3 rounded-full bg-espresso-900/85 text-cream-50 text-xs font-bold px-3 py-1 tabular-nums">
              {formatDuration(video.duration_sec)}
            </span>
          )}
          {video.is_favorite && (
            <span
              className="absolute top-3 left-3 rounded-full bg-amber-400 text-espresso-900 text-xs font-extrabold px-3 py-1 shadow-sm flex items-center gap-1"
              aria-label="最愛影片"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
              </svg>
              最愛
            </span>
          )}
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 border border-amber-300 px-3.5 py-1 text-xs font-extrabold text-tangerine-700">
              <span>{categoryLabel}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-espresso-900 leading-tight line-clamp-2">
              {video.title}
            </h2>

            {video.channel_name && (
              <p className="text-sm sm:text-base font-semibold text-espresso-500">
                {video.channel_name}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onPlay}
              disabled={isResolving}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-tangerine-600 hover:bg-tangerine-700 active:translate-y-0.5 text-white font-extrabold text-base sm:text-lg px-6 py-3 shadow-sm transition disabled:opacity-60"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
              <span>{isResolving ? "正在準備影片..." : "按 OK 立即播放"}</span>
            </button>

            <span className="text-xs sm:text-sm font-semibold text-espresso-500">
              遙控器方向鍵 ↑ ↓ ← → 揀選故事
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
