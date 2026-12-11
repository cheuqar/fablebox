"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchTvHomeFull,
  fetchVideoStream,
  recordWatchLog,
  ScreenTimeStatus,
  TvCategoryRow,
  TvVideo,
} from "@/lib/api";
import {
  isRunningInAndroidTvShell,
  openNativeServerSettings,
  playInAndroidExoPlayer,
} from "@/lib/androidBridge";
import { HeroSpotlight } from "@/components/tv/HeroSpotlight";
import { ScreenTimeBar } from "@/components/tv/ScreenTimeBar";
import { SleepyLockOverlay } from "@/components/tv/SleepyLockOverlay";
import { TvWebPlayer } from "@/components/tv/TvWebPlayer";
import { VideoCard } from "@/components/tv/VideoCard";

interface DisplayRow {
  key: string;
  name: string;
  icon_emoji: string;
  videos: TvVideo[];
}

export default function TvHomePage() {
  const [categories, setCategories] = useState<TvCategoryRow[]>([]);
  const [favorites, setFavorites] = useState<TvVideo[]>([]);
  const [recent, setRecent] = useState<TvVideo[]>([]);
  const [screenTime, setScreenTime] = useState<ScreenTimeStatus | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Single atomic focus state avoids StrictMode nested-setState warnings
  const [focus, setFocus] = useState<{ row: number; col: number }>({
    row: 0,
    col: 0,
  });

  const [activeStream, setActiveStream] = useState<{
    title: string;
    streamUrl: string;
    youtubeId: string;
  } | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const loadHome = useCallback(async () => {
    try {
      const data = await fetchTvHomeFull();
      setCategories(data.categories);
      setFavorites(data.favorites);
      setRecent(data.recent);
      setScreenTime(data.screen_time || null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法載入電視節目庫");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  // Listen for native Android ExoPlayer completion callbacks
  useEffect(() => {
    window.onNativeVideoEnded = async (youtubeId, watchedSec, completed) => {
      await recordWatchLog(youtubeId, watchedSec, completed);
      await loadHome();
    };
    return () => {
      delete window.onNativeVideoEnded;
    };
  }, [loadHome]);

  const rows: DisplayRow[] = useMemo(() => {
    const out: DisplayRow[] = [];
    if (favorites.length > 0) {
      out.push({
        key: "favorites",
        name: "最愛精選",
        icon_emoji: "⭐",
        videos: favorites,
      });
    }
    if (recent.length > 0) {
      out.push({
        key: "recent",
        name: "再睇一次",
        icon_emoji: "🔁",
        videos: recent,
      });
    }
    for (const c of categories) {
      out.push({
        key: `cat-${c.category_id}`,
        name: c.name,
        icon_emoji: c.icon_emoji,
        videos: c.videos,
      });
    }
    return out;
  }, [favorites, recent, categories]);

  // Clamp focus safely whenever row lengths change
  useEffect(() => {
    if (rows.length === 0) return;
    setFocus((prev) => {
      const row = Math.min(prev.row, rows.length - 1);
      const col = Math.min(prev.col, Math.max(0, rows[row].videos.length - 1));
      if (row === prev.row && col === prev.col) return prev;
      return { row, col };
    });
  }, [rows]);

  // Smoothly scroll focused card into view
  useEffect(() => {
    if (screenTime?.locked || activeStream) return;
    const key = `${focus.row}-${focus.col}`;
    const el = cardRefs.current[key];
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
    }
  }, [focus, rows, screenTime?.locked, activeStream]);

  const handlePlay = useCallback(
    async (video: TvVideo) => {
      setResolvingId(video.youtube_id);
      setToast(null);
      try {
        const useHd = isRunningInAndroidTvShell();
        const resolved = await fetchVideoStream(
          video.youtube_id,
          useHd ? "hd" : "muxed"
        );
        const handledByNative = playInAndroidExoPlayer(
          resolved.stream_url,
          resolved.title || video.title,
          video.youtube_id,
          resolved.audio_url
        );
        if (!handledByNative) {
          setActiveStream({
            title: resolved.title || video.title,
            streamUrl: resolved.stream_url,
            youtubeId: video.youtube_id,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.startsWith("SCREEN_TIME_LOCKED")) {
          await loadHome();
        } else {
          setToast(msg || "暫時未能載入影片串流，請稍後再試");
        }
      } finally {
        setResolvingId(null);
      }
    },
    [loadHome]
  );

  // D-pad & keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeStream || screenTime?.locked) return;
      if (!rows.length) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocus((prev) => {
          const nextRow = Math.min(rows.length - 1, prev.row + 1);
          const nextCol = Math.min(rows[nextRow].videos.length - 1, prev.col);
          return { row: nextRow, col: Math.max(0, nextCol) };
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocus((prev) => {
          const prevRow = Math.max(0, prev.row - 1);
          const prevCol = Math.min(rows[prevRow].videos.length - 1, prev.col);
          return { row: prevRow, col: Math.max(0, prevCol) };
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setFocus((prev) => ({
          row: prev.row,
          col: Math.min(rows[prev.row].videos.length - 1, prev.col + 1),
        }));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setFocus((prev) => ({
          row: prev.row,
          col: Math.max(0, prev.col - 1),
        }));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const video = rows[focus.row]?.videos[focus.col];
        if (video) handlePlay(video);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rows, focus, activeStream, screenTime?.locked, handlePlay]);

  const focusedRowObj = rows[focus.row];
  const focusedVideo = focusedRowObj?.videos[focus.col];

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cream-100 text-espresso-900 gap-4">
        <div className="w-12 h-12 border-4 border-tangerine-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xl font-extrabold text-espresso-700">
          正在準備小朋友嘅故事書節目單...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cream-100 p-8 text-center">
        <div className="max-w-md w-full rounded-[28px] bg-cream-50 border-2 border-cream-300 shadow-storybook p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-rose-700">連線不到家庭後端</h1>
          <p className="text-sm font-semibold text-espresso-500">{error}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadHome}
              className="px-5 py-2.5 rounded-2xl bg-tangerine-600 hover:bg-tangerine-700 text-white font-extrabold text-sm"
            >
              重新連線
            </button>
            {isRunningInAndroidTvShell() && (
              <button
                type="button"
                onClick={() => openNativeServerSettings()}
                className="px-5 py-2.5 rounded-2xl bg-cream-200 hover:bg-cream-300 text-espresso-900 font-extrabold text-sm"
              >
                設定伺服器位址
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-cream-100 via-cream-50 to-cream-200 text-espresso-900 px-6 sm:px-10 py-6 sm:py-8 select-none">
      <ScreenTimeBar screenTime={screenTime} />

      {toast && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-rose-50 border-2 border-rose-300 px-5 py-3 text-rose-800 font-bold text-sm flex items-center justify-between"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-rose-600 font-extrabold px-2"
          >
            ✕
          </button>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-16 max-w-lg mx-auto rounded-[28px] bg-cream-50 border-2 border-cream-300 shadow-storybook p-10 text-center space-y-3">
          <h2 className="text-2xl font-extrabold text-espresso-900">
            節目單仲係空嘅
          </h2>
          <p className="text-base font-semibold text-espresso-500">
            請家長前往管理後台（/admin）或透過 AI MCP 批准安全影片，節目就會立即出現！
          </p>
        </div>
      ) : (
        <>
          {focusedVideo && focusedRowObj && (
            <HeroSpotlight
              video={focusedVideo}
              categoryLabel={`${focusedRowObj.icon_emoji} ${focusedRowObj.name}`}
              isResolving={resolvingId === focusedVideo.youtube_id}
              onPlay={() => handlePlay(focusedVideo)}
            />
          )}

          <div className="space-y-9 pb-16">
            {rows.map((row, rIdx) => (
              <section key={row.key}>
                <h2 className="text-xl sm:text-2xl font-extrabold mb-3 flex items-center gap-2.5 text-espresso-900">
                  <span className="text-2xl sm:text-3xl">{row.icon_emoji}</span>
                  <span>{row.name}</span>
                  <span className="text-xs font-extrabold rounded-full bg-cream-200 border border-cream-300 text-espresso-500 px-2.5 py-0.5 tabular-nums">
                    {row.videos.length}
                  </span>
                </h2>

                <div className="flex gap-5 sm:gap-6 overflow-x-auto no-scrollbar py-3 px-2">
                  {row.videos.map((video, cIdx) => (
                    <VideoCard
                      key={`${row.key}-${video.youtube_id}`}
                      video={video}
                      isFocused={rIdx === focus.row && cIdx === focus.col}
                      isResolving={resolvingId === video.youtube_id}
                      buttonRef={(el) => {
                        cardRefs.current[`${rIdx}-${cIdx}`] = el;
                      }}
                      onFocus={() => setFocus({ row: rIdx, col: cIdx })}
                      onClick={() => handlePlay(video)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      {screenTime?.locked && (
        <SleepyLockOverlay
          screenTime={screenTime}
          onUnlocked={(updated) => setScreenTime(updated)}
        />
      )}

      {activeStream && (
        <TvWebPlayer
          title={activeStream.title}
          streamUrl={activeStream.streamUrl}
          youtubeId={activeStream.youtubeId}
          onClose={async (watchedSec, completed) => {
            const vidId = activeStream.youtubeId;
            setActiveStream(null);
            await recordWatchLog(vidId, watchedSec, completed);
            await loadHome();
          }}
        />
      )}
    </div>
  );
}
