"use client";

import { useEffect, useRef, useState } from "react";
import { AdminVideo, adminFetch, ResolvedStream } from "@/lib/api";

interface VideoPreviewModalProps {
  video: AdminVideo | null;
  pin: string;
  onClose: () => void;
  onStatusChange: (youtubeId: string, status: "approved" | "banned") => Promise<void>;
}

export function VideoPreviewModal({
  video,
  pin,
  onClose,
  onStatusChange,
}: VideoPreviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (video) {
      if (!dlg.open) dlg.showModal();
      setLoading(true);
      setError(null);
      setStreamUrl(null);
      adminFetch<ResolvedStream>(
        `/api/admin/videos/${encodeURIComponent(video.youtube_id)}/preview-stream`,
        pin
      )
        .then((res) => setStreamUrl(res.stream_url))
        .catch((err) =>
          setError(err instanceof Error ? err.message : "無法載入預覽串流")
        )
        .finally(() => setLoading(false));
    } else if (dlg.open) {
      dlg.close();
      setStreamUrl(null);
    }
  }, [video, pin]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="rounded-3xl bg-cream-50 text-espresso-900 border-2 border-cream-300 shadow-storybook p-0 max-w-3xl w-[95vw]"
    >
      {video && (
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold line-clamp-2">{video.title}</h2>
              <p className="text-xs font-semibold text-espresso-500 mt-0.5">
                {video.channel_name} · ID: {video.youtube_id}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-cream-200 hover:bg-cream-300 font-bold flex-shrink-0"
            >
              ✕
            </button>
          </div>

          <div className="aspect-video rounded-2xl bg-black overflow-hidden flex items-center justify-center">
            {loading && (
              <div className="text-cream-100 text-sm font-bold">
                正在以無廣告串流載入預覽...
              </div>
            )}
            {error && (
              <div className="p-6 text-center text-rose-300 text-sm font-semibold">
                {error}
              </div>
            )}
            {streamUrl && (
              <video
                src={streamUrl}
                controls
                autoPlay
                playsInline
                className="w-full h-full"
              />
            )}
          </div>

          {video.curation_note && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-semibold text-espresso-700">
              AI／家長備註：{video.curation_note}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-cream-200">
            {video.status !== "banned" && (
              <button
                type="button"
                onClick={async () => {
                  await onStatusChange(video.youtube_id, "banned");
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold"
              >
                Ban 此影片
              </button>
            )}
            {video.status !== "approved" && (
              <button
                type="button"
                onClick={async () => {
                  await onStatusChange(video.youtube_id, "approved");
                  onClose();
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold"
              >
                批准上電視
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
