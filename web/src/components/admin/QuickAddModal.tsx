"use client";

import { useEffect, useRef, useState } from "react";
import { AdminCategory, adminFetch, formatDuration, InspectedVideo } from "@/lib/api";

interface QuickAddModalProps {
  open: boolean;
  pin: string;
  categories: AdminCategory[];
  onClose: () => void;
  onAdded: (message: string) => void;
}

export function QuickAddModal({
  open,
  pin,
  categories,
  onClose,
  onAdded,
}: QuickAddModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [inspecting, setInspecting] = useState(false);
  const [meta, setMeta] = useState<InspectedVideo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState<string>("");
  const [status, setStatus] = useState<"approved" | "pending">("approved");
  const [isFavorite, setIsFavorite] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const resetAndClose = () => {
    setUrlInput("");
    setMeta(null);
    setError(null);
    setNote("");
    setIsFavorite(false);
    setStatus("approved");
    onClose();
  };

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setInspecting(true);
    setError(null);
    setMeta(null);
    try {
      const data = await adminFetch<InspectedVideo>("/api/admin/videos/inspect", pin, {
        method: "POST",
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      setMeta(data);
      if (!categoryId && categories.length > 0) {
        setCategoryId(String(categories[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "無法解析 YouTube 連結");
    } finally {
      setInspecting(false);
    }
  };

  const handleSave = async () => {
    if (!meta) return;
    setSaving(true);
    setError(null);
    try {
      const res = await adminFetch<{
        added_count: number;
        skipped_banned: string[];
        skipped_existing: string[];
      }>("/api/admin/videos", pin, {
        method: "POST",
        body: JSON.stringify([
          {
            youtube_id: meta.youtube_id,
            title: meta.title,
            channel_id: meta.channel_id,
            channel_name: meta.channel_name,
            duration_sec: meta.duration_sec,
            thumbnail_url: meta.thumbnail_url,
            category_id: categoryId ? Number(categoryId) : null,
            status,
            is_favorite: isFavorite,
            curation_note: note.trim() || "家長貼上連結手動精選",
          },
        ]),
      });

      if (res.skipped_banned.length > 0) {
        setError("此影片或頻道已在永久黑名單中，系統已自動攔截。");
        setSaving(false);
        return;
      }
      if (res.skipped_existing.length > 0) {
        onAdded(`影片「${meta.title}」已在資料庫中`);
      } else {
        onAdded(`已成功加入影片「${meta.title}」`);
      }
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "儲存失敗");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={resetAndClose}
      className="rounded-3xl bg-cream-50 text-espresso-900 border-2 border-cream-300 shadow-storybook p-0 max-w-xl w-[94vw]"
    >
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-cream-300 pb-3">
          <h2 className="text-lg font-extrabold">貼上 YouTube 連結快速加片</h2>
          <button
            type="button"
            onClick={resetAndClose}
            className="w-8 h-8 rounded-full bg-cream-200 hover:bg-cream-300 text-espresso-700 font-bold"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleInspect} className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="貼上 youtube.com/watch?v=... 或 youtu.be/... 或 11位 ID"
            className="flex-1 rounded-xl bg-white border-2 border-cream-300 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={inspecting || !urlInput.trim()}
            className="px-4 py-2.5 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-sm font-extrabold disabled:opacity-50"
          >
            {inspecting ? "讀取中..." : "讀取資料"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 px-4 py-2.5 text-sm font-bold text-rose-800">
            {error}
          </div>
        )}

        {meta && (
          <div className="rounded-2xl bg-white border-2 border-cream-300 p-4 space-y-4">
            <div className="flex gap-4">
              <img
                src={meta.thumbnail_url}
                alt={meta.title}
                className="w-36 aspect-video rounded-xl object-cover bg-cream-200 flex-shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <h3 className="font-extrabold text-sm line-clamp-2">{meta.title}</h3>
                <p className="text-xs font-semibold text-espresso-500">
                  {meta.channel_name} {meta.duration_sec > 0 ? `· ${formatDuration(meta.duration_sec)}` : ""}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {meta.is_short && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-tangerine-700 text-xs font-bold">
                      警示：疑似 Shorts 短片
                    </span>
                  )}
                  {meta.channel_is_blocked && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">
                      黑名單頻道：{meta.blocked_reason || "已封鎖"}
                    </span>
                  )}
                  {meta.already_exists && (
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                      已在片庫（{meta.existing_status}）
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-espresso-700 space-y-1">
                <span>電視分類</span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
                >
                  <option value="">（未分類）</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon_emoji} {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-espresso-700 space-y-1">
                <span>審核狀態</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "approved" | "pending")}
                  className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
                >
                  <option value="approved">立即批准上電視</option>
                  <option value="pending">放入待審核</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-bold text-espresso-700 space-y-1">
              <span>策展備註（選填）</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：BBC 官方全集，適合睡前觀看"
                className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
              />
            </label>

            <label className="inline-flex items-center gap-2 text-sm font-bold text-espresso-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="w-4 h-4 accent-tangerine-600"
              />
              <span>同時標記為「⭐ 最愛精選」</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-cream-200">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2 rounded-xl bg-cream-200 hover:bg-cream-300 text-sm font-bold"
              >
                取消
              </button>
              <button
                type="button"
                disabled={saving || meta.channel_is_blocked}
                onClick={handleSave}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold disabled:opacity-50"
              >
                {saving ? "加入中..." : "確認加入片庫"}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
