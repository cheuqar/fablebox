"use client";

import { TvVideo, formatDuration } from "@/lib/api";

interface VideoCardProps {
  video: TvVideo;
  isFocused: boolean;
  isResolving: boolean;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onFocus: () => void;
  onClick: () => void;
}

export function VideoCard({
  video,
  isFocused,
  isResolving,
  buttonRef,
  onFocus,
  onClick,
}: VideoCardProps) {
  return (
    <button
      type="button"
      ref={buttonRef}
      onFocus={onFocus}
      onClick={onClick}
      className={`group flex-shrink-0 w-72 sm:w-80 rounded-[24px] overflow-hidden text-left transition-all duration-150 outline-none bg-cream-50 border-2 ${
        isFocused
          ? "border-tangerine-600 ring-4 ring-amber-300/80 scale-[1.04] shadow-storybook-focus z-10"
          : "border-cream-300 shadow-storybook-sm opacity-90 hover:opacity-100"
      }`}
    >
      <div className="relative aspect-video bg-cream-200 overflow-hidden">
        <img
          src={video.thumbnail_url}
          alt={video.title}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {video.duration_sec > 0 && (
          <span className="absolute bottom-2.5 right-2.5 bg-espresso-900/85 text-cream-50 text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums">
            {formatDuration(video.duration_sec)}
          </span>
        )}
        {video.is_favorite && (
          <span
            className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full bg-amber-400 text-espresso-900 flex items-center justify-center shadow"
            aria-label="最愛"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
            </svg>
          </span>
        )}
        {isResolving && (
          <div className="absolute inset-0 bg-espresso-900/70 flex flex-col items-center justify-center text-cream-50 font-extrabold gap-2">
            <span className="w-7 h-7 border-4 border-amber-300 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">載入無廣告串流...</span>
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="font-extrabold text-base text-espresso-900 line-clamp-2 leading-snug">
          {video.title}
        </div>
        <div className="text-xs font-semibold text-espresso-500 mt-1.5 truncate">
          {video.channel_name || "官方精選頻道"}
        </div>
      </div>
    </button>
  );
}
