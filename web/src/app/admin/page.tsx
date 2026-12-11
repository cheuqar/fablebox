"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminCategory,
  AdminVideo,
  adminFetch,
  BlockedChannel,
  CuratorRule,
  FamilySettings,
  formatDuration,
  VideoCounts,
  WatchStats,
} from "@/lib/api";
import { AdminBlockedTab } from "@/components/admin/AdminBlockedTab";
import { AdminInsightsTab } from "@/components/admin/AdminInsightsTab";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";
import { QuickAddModal } from "@/components/admin/QuickAddModal";
import { VideoPreviewModal } from "@/components/admin/VideoPreviewModal";

type Tab =
  | "pending"
  | "approved"
  | "banned"
  | "insights"
  | "categories"
  | "rules"
  | "blocked"
  | "settings";

export default function AdminDashboardPage() {
  const [pin, setPin] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [tab, setTab] = useState<Tab>("pending");
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [counts, setCounts] = useState<VideoCounts>({
    pending: 0,
    approved: 0,
    banned: 0,
  });
  const [rules, setRules] = useState<CuratorRule[]>([]);
  const [blockedChannels, setBlockedChannels] = useState<BlockedChannel[]>([]);
  const [stats, setStats] = useState<WatchStats | null>(null);
  const [familySettings, setFamilySettings] = useState<FamilySettings | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Filters & bulk selection
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCatId, setFilterCatId] = useState<string>("");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkCatId, setBulkCatId] = useState<string>("");

  // Modals & inline edit
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<AdminVideo | null>(null);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNote, setEditNote] = useState("");

  // Category forms
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("📺");
  const [mergeSourceId, setMergeSourceId] = useState("");
  const [mergeTargetId, setMergeTargetId] = useState("");
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatEmoji, setEditCatEmoji] = useState("📺");

  // Curator rule form
  const [ruleType, setRuleType] = useState<"channel" | "search_query">("channel");
  const [ruleTarget, setRuleTarget] = useState("");
  const [ruleCatId, setRuleCatId] = useState("");
  const [ruleMinSec, setRuleMinSec] = useState(90);
  const [ruleExclude, setRuleExclude] = useState("unboxing,reaction,toy review,shorts");

  useEffect(() => {
    const saved = sessionStorage.getItem("kids_tv_admin_pin");
    if (saved) setPin(saved);
  }, []);

  const loadData = useCallback(async () => {
    if (!pin) return;
    try {
      const catRes = await adminFetch<{ categories: AdminCategory[] }>(
        "/api/admin/categories",
        pin
      );
      setCategories(catRes.categories);

      if (tab === "pending" || tab === "approved" || tab === "banned") {
        const params = new URLSearchParams({ status: tab, limit: "100" });
        if (searchQuery.trim()) params.set("q", searchQuery.trim());
        if (filterCatId) params.set("category_id", filterCatId);
        if (favoriteOnly) params.set("favorite_only", "true");
        const vidRes = await adminFetch<{
          videos: AdminVideo[];
          counts: VideoCounts;
        }>(`/api/admin/videos?${params.toString()}`, pin);
        setVideos(vidRes.videos);
        if (vidRes.counts) setCounts(vidRes.counts);
      } else {
        const cntRes = await adminFetch<{ counts: VideoCounts }>(
          "/api/admin/videos?limit=1",
          pin
        );
        if (cntRes.counts) setCounts(cntRes.counts);
      }

      if (tab === "rules") {
        const rRes = await adminFetch<{ rules: CuratorRule[] }>("/api/admin/rules", pin);
        setRules(rRes.rules);
      } else if (tab === "blocked") {
        const bRes = await adminFetch<{ blocked_channels: BlockedChannel[] }>(
          "/api/admin/blocked-channels",
          pin
        );
        setBlockedChannels(bRes.blocked_channels);
      } else if (tab === "insights") {
        const sRes = await adminFetch<WatchStats>("/api/admin/stats?days=7", pin);
        setStats(sRes);
      } else if (tab === "settings") {
        const setRes = await adminFetch<{ settings: FamilySettings }>(
          "/api/admin/settings",
          pin
        );
        setFamilySettings(setRes.settings);
      }
      setAuthError(null);
    } catch (err) {
      if (err instanceof Error && err.message === "PIN_INVALID") {
        sessionStorage.removeItem("kids_tv_admin_pin");
        setPin("");
        setAuthError("家長 PIN 碼不正確");
      } else {
        setStatusMsg(err instanceof Error ? err.message : "載入失敗");
      }
    }
  }, [pin, tab, searchQuery, filterCatId, favoriteOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput) return;
    setVerifying(true);
    setAuthError(null);
    try {
      await adminFetch("/api/admin/auth/verify", pinInput, { method: "POST" });
      sessionStorage.setItem("kids_tv_admin_pin", pinInput);
      setPin(pinInput);
      setPinInput("");
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message === "PIN_INVALID"
          ? "家長 PIN 碼不正確"
          : err instanceof Error
          ? err.message
          : "驗證失敗"
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("kids_tv_admin_pin");
    setPin("");
  };

  const updateVideo = async (
    youtubeId: string,
    patch: Partial<{
      status: "approved" | "banned" | "pending";
      category_id: number | null;
      is_favorite: boolean;
      title: string;
      curation_note: string;
    }>
  ) => {
    await adminFetch("/api/admin/videos", pin, {
      method: "PATCH",
      body: JSON.stringify({
        updates: [{ youtube_id: youtubeId, ...patch }],
      }),
    });
    setStatusMsg(`已更新影片 ${youtubeId}`);
    loadData();
  };

  const handleBulkUpdate = async (
    patch: Partial<{ status: "approved" | "banned"; category_id: number | null }>
  ) => {
    if (selectedIds.size === 0) return;
    const updates = Array.from(selectedIds).map((id) => ({
      youtube_id: id,
      ...patch,
    }));
    await adminFetch("/api/admin/videos", pin, {
      method: "PATCH",
      body: JSON.stringify({ updates }),
    });
    setStatusMsg(`已批次更新 ${updates.length} 條影片`);
    setSelectedIds(new Set());
    loadData();
  };

  const handleDeleteVideo = async (youtubeId: string, title: string) => {
    if (!confirm(`確定永久從資料庫刪除「${title}」？`)) return;
    await adminFetch(`/api/admin/videos/${encodeURIComponent(youtubeId)}`, pin, {
      method: "DELETE",
    });
    setStatusMsg(`已刪除影片「${title}」`);
    loadData();
  };

  const handleBanChannel = async (channelId: string, channelName: string) => {
    if (!confirm(`確定永久封鎖頻道「${channelName || channelId}」並下架其所有影片？`))
      return;
    await adminFetch("/api/admin/blocked-channels", pin, {
      method: "POST",
      body: JSON.stringify({
        channel_id: channelId,
        channel_name: channelName,
        reason: "家長於管理後台手動封鎖",
      }),
    });
    setStatusMsg(`已永久封鎖頻道：${channelName || channelId}`);
    loadData();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await adminFetch("/api/admin/categories", pin, {
      method: "POST",
      body: JSON.stringify({
        name: newCatName.trim(),
        icon_emoji: newCatEmoji || "📺",
        sort_order: categories.length + 1,
      }),
    });
    setNewCatName("");
    setStatusMsg("已新增分類");
    loadData();
  };

  const handleSaveCategoryEdit = async (cat: AdminCategory) => {
    await adminFetch("/api/admin/categories", pin, {
      method: "POST",
      body: JSON.stringify({
        id: cat.id,
        name: editCatName.trim() || cat.name,
        icon_emoji: editCatEmoji || cat.icon_emoji,
        sort_order: cat.sort_order,
        is_active: cat.is_active,
      }),
    });
    setEditingCatId(null);
    setStatusMsg("已更新分類");
    loadData();
  };

  const handleMoveCategory = async (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    await adminFetch("/api/admin/categories/reorder", pin, {
      method: "PATCH",
      body: JSON.stringify({ ordered_ids: reordered.map((c) => c.id) }),
    });
    loadData();
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    if (!confirm(`確定刪除分類「${cat.name}」？（影片會保留並改為未分類）`)) return;
    await adminFetch(`/api/admin/categories/${cat.id}`, pin, { method: "DELETE" });
    setStatusMsg(`已刪除分類「${cat.name}」`);
    loadData();
  };

  const handleMergeCategories = async () => {
    if (!mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId) return;
    await adminFetch("/api/admin/categories/merge", pin, {
      method: "POST",
      body: JSON.stringify({
        source_category_ids: [Number(mergeSourceId)],
        target_category_id: Number(mergeTargetId),
      }),
    });
    setMergeSourceId("");
    setMergeTargetId("");
    setStatusMsg("分類已安全合併（影片及規則已自動轉移）");
    loadData();
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleTarget.trim()) return;
    await adminFetch("/api/admin/rules", pin, {
      method: "POST",
      body: JSON.stringify({
        rule_type: ruleType,
        target_value: ruleTarget.trim(),
        category_id: ruleCatId ? Number(ruleCatId) : null,
        min_duration_sec: Number(ruleMinSec) || 90,
        exclude_keywords: ruleExclude,
      }),
    });
    setRuleTarget("");
    setStatusMsg("已新增自動抓片規則");
    loadData();
  };

  const handleRunCuratorNow = async (ruleId?: number) => {
    setStatusMsg("正在執行抓片任務...");
    const qs = ruleId ? `?rule_id=${ruleId}` : "";
    const res = await adminFetch<{ total_added_pending: number }>(
      `/api/admin/jobs/run-curator${qs}`,
      pin,
      { method: "POST" }
    );
    setStatusMsg(`抓片完成！新增 ${res.total_added_pending} 條待審核影片`);
    loadData();
  };

  if (!pin) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-cream-100 p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl bg-white border-2 border-cream-300 shadow-storybook p-8 space-y-5"
        >
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold text-espresso-900">
              FableBox 家長控制中心
            </h1>
            <p className="text-sm text-espresso-500">
              請輸入家長 PIN 碼（預設 1234）
            </p>
          </div>
          {authError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm font-bold text-rose-700 text-center">
              {authError}
            </div>
          )}
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="輸入 PIN 碼"
            autoFocus
            className="w-full rounded-2xl bg-cream-50 border-2 border-cream-300 px-4 py-3 text-center text-xl tracking-[0.35em]"
          />
          <button
            type="submit"
            disabled={verifying || !pinInput}
            className="w-full rounded-2xl bg-tangerine-600 hover:bg-tangerine-700 text-white py-3 font-extrabold transition disabled:opacity-50"
          >
            {verifying ? "驗證中..." : "進入管理後台"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 text-espresso-900 p-4 sm:p-6 max-w-7xl mx-auto">
      <header className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-5 border-b-2 border-cream-300">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            FableBox 家長控制中心
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-espresso-500 mt-0.5">
            白名單影片審核、護眼螢幕時間與 AI MCP 策展工作台
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="px-4 py-2 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-sm font-extrabold shadow-sm"
          >
            + 貼上連結加片
          </button>
          <button
            type="button"
            onClick={() => handleRunCuratorNow()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm"
          >
            立即抓片
          </button>
          <a
            href="/tv"
            className="px-4 py-2 rounded-xl bg-white border-2 border-cream-300 hover:bg-cream-200 text-sm font-bold"
          >
            預覽電視
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl bg-cream-200 hover:bg-cream-300 text-espresso-700 text-sm font-bold"
          >
            鎖定
          </button>
        </div>
      </header>

      {statusMsg && (
        <div className="mb-5 rounded-2xl bg-amber-50 border-2 border-amber-300 px-4 py-3 text-sm font-bold text-espresso-800 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-espresso-500 font-extrabold px-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 mb-6">
        {(
          [
            ["pending", `待審核 (${counts.pending})`],
            ["approved", `已批准 (${counts.approved})`],
            ["banned", `已封鎖 (${counts.banned})`],
            ["insights", "觀看統計"],
            ["categories", "分類管理"],
            ["rules", "抓片規則"],
            ["blocked", "黑名單頻道"],
            ["settings", "護眼與設定"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition border-2 ${
              tab === key
                ? "bg-tangerine-600 text-white border-tangerine-600 shadow-sm"
                : "bg-white text-espresso-700 border-cream-300 hover:bg-cream-200"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Video Review Lists */}
      {(tab === "pending" || tab === "approved" || tab === "banned") && (
        <div className="space-y-5">
          {/* Search & Filter Toolbar */}
          <div className="rounded-2xl bg-white border-2 border-cream-300 p-4 flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-2.5 flex-1">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋標題、頻道或 AI 備註..."
                className="flex-1 min-w-[200px] rounded-xl bg-cream-50 border border-cream-300 px-3.5 py-2 text-sm"
              />
              <select
                value={filterCatId}
                onChange={(e) => setFilterCatId(e.target.value)}
                className="rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm font-semibold"
              >
                <option value="">全部分類</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon_emoji} {c.name}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-cream-50 border border-cream-300 text-xs font-extrabold cursor-pointer">
                <input
                  type="checkbox"
                  checked={favoriteOnly}
                  onChange={(e) => setFavoriteOnly(e.target.checked)}
                  className="accent-tangerine-600"
                />
                <span>只看最愛 ⭐</span>
              </label>
            </div>

            {videos.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (selectedIds.size === videos.length) {
                    setSelectedIds(new Set());
                  } else {
                    setSelectedIds(new Set(videos.map((v) => v.youtube_id)));
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-cream-200 hover:bg-cream-300 text-xs font-extrabold"
              >
                {selectedIds.size === videos.length ? "取消全選" : "全選此頁"}
              </button>
            )}
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && (
            <div className="rounded-2xl bg-espresso-900 text-cream-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <span className="text-sm font-extrabold">
                已選取 {selectedIds.size} 條影片
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkCatId}
                  onChange={(e) => setBulkCatId(e.target.value)}
                  className="rounded-lg bg-espresso-700 text-white text-xs px-2.5 py-1.5"
                >
                  <option value="">移至分類...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon_emoji} {c.name}
                    </option>
                  ))}
                </select>
                {bulkCatId && (
                  <button
                    type="button"
                    onClick={() =>
                      handleBulkUpdate({ category_id: Number(bulkCatId) })
                    }
                    className="px-3 py-1.5 rounded-lg bg-amber-400 text-espresso-900 text-xs font-extrabold"
                  >
                    套用分類
                  </button>
                )}
                {tab !== "approved" && (
                  <button
                    type="button"
                    onClick={() => handleBulkUpdate({ status: "approved" })}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white text-xs font-extrabold"
                  >
                    批次批准
                  </button>
                )}
                {tab !== "banned" && (
                  <button
                    type="button"
                    onClick={() => handleBulkUpdate({ status: "banned" })}
                    className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-extrabold"
                  >
                    批次封鎖
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Video Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.length === 0 ? (
              <div className="col-span-full rounded-2xl bg-white border-2 border-cream-300 py-16 text-center text-espresso-500 font-semibold">
                此篩選條件下沒有影片
              </div>
            ) : (
              videos.map((v) => {
                const isSelected = selectedIds.has(v.youtube_id);
                const isEditing = editingVideoId === v.youtube_id;

                return (
                  <div
                    key={v.youtube_id}
                    className={`rounded-2xl bg-white border-2 overflow-hidden flex flex-col shadow-storybook-sm transition ${
                      isSelected ? "border-tangerine-600 ring-2 ring-amber-300" : "border-cream-300"
                    }`}
                  >
                    <div className="relative aspect-video bg-cream-200 group">
                      <button
                        type="button"
                        onClick={() => setPreviewVideo(v)}
                        className="w-full h-full block text-left"
                        title="點擊預覽播放影片"
                      >
                        <img
                          src={v.thumbnail_url}
                          alt={v.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 px-3 py-1.5 rounded-full bg-espresso-900/90 text-white text-xs font-extrabold transition">
                            預覽播放
                          </span>
                        </span>
                      </button>

                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          setSelectedIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(v.youtube_id)) next.delete(v.youtube_id);
                            else next.add(v.youtube_id);
                            return next;
                          });
                        }}
                        aria-label={`選取 ${v.title}`}
                        className="absolute top-2.5 left-2.5 w-5 h-5 accent-tangerine-600 cursor-pointer"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          updateVideo(v.youtube_id, { is_favorite: !v.is_favorite })
                        }
                        title={v.is_favorite ? "取消最愛" : "加為最愛"}
                        className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow text-sm ${
                          v.is_favorite
                            ? "bg-amber-400 text-espresso-900"
                            : "bg-white/90 text-espresso-400 hover:text-amber-500"
                        }`}
                      >
                        ★
                      </button>

                      {v.duration_sec > 0 && (
                        <span className="absolute bottom-2 right-2 bg-espresso-900/85 text-white text-xs font-bold px-2 py-0.5 rounded-full tabular-nums">
                          {formatDuration(v.duration_sec)}
                        </span>
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full rounded-lg bg-cream-50 border border-cream-300 px-2.5 py-1.5 text-sm font-bold"
                          />
                          <textarea
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            rows={2}
                            placeholder="策展備註"
                            className="w-full rounded-lg bg-cream-50 border border-cream-300 px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await updateVideo(v.youtube_id, {
                                  title: editTitle,
                                  curation_note: editNote,
                                });
                                setEditingVideoId(null);
                              }}
                              className="px-3 py-1 rounded-lg bg-tangerine-600 text-white text-xs font-bold"
                            >
                              儲存
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingVideoId(null)}
                              className="px-3 py-1 rounded-lg bg-cream-200 text-xs font-bold"
                            >
                              取消
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-extrabold text-sm line-clamp-2">
                              {v.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingVideoId(v.youtube_id);
                                setEditTitle(v.title);
                                setEditNote(v.curation_note || "");
                              }}
                              className="text-xs font-bold text-espresso-500 hover:text-tangerine-700 flex-shrink-0"
                            >
                              編輯
                            </button>
                          </div>
                          <div className="text-xs font-semibold text-espresso-500 mt-1">
                            {v.channel_name}
                          </div>
                          {v.curation_note && (
                            <div className="mt-2 text-xs bg-amber-50 border border-amber-200 text-espresso-700 rounded-xl p-2">
                              {v.curation_note}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-2 pt-2 border-t border-cream-200">
                        <select
                          value={v.category_id ?? ""}
                          onChange={(e) =>
                            updateVideo(v.youtube_id, {
                              category_id: e.target.value
                                ? Number(e.target.value)
                                : null,
                            })
                          }
                          className="w-full rounded-xl bg-cream-50 border border-cream-300 text-xs font-semibold px-2.5 py-1.5"
                        >
                          <option value="">（未分類）</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.icon_emoji} {c.name}
                            </option>
                          ))}
                        </select>

                        <div className="flex flex-wrap gap-1.5">
                          {v.status !== "approved" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateVideo(v.youtube_id, { status: "approved" })
                              }
                              className="flex-1 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                            >
                              批准上電視
                            </button>
                          )}
                          {v.status !== "banned" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateVideo(v.youtube_id, { status: "banned" })
                              }
                              className="flex-1 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold"
                            >
                              Ban 片
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleBanChannel(v.channel_id, v.channel_name)
                            }
                            className="px-2.5 py-1.5 rounded-xl bg-cream-200 hover:bg-rose-100 text-xs font-bold text-rose-800"
                          >
                            拉黑頻道
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVideo(v.youtube_id, v.title)}
                            className="px-2.5 py-1.5 rounded-xl bg-cream-200 hover:bg-cream-300 text-xs font-bold text-espresso-700"
                          >
                            刪除
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === "insights" && (
        <AdminInsightsTab
          stats={stats}
          pin={pin}
          onRefresh={loadData}
          onMessage={setStatusMsg}
        />
      )}

      {/* Categories Tab */}
      {tab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-4">
            <h2 className="font-extrabold text-lg">現有分類與排序</h2>
            <ul className="space-y-2.5">
              {categories.map((c, idx) => (
                <li
                  key={c.id}
                  className="rounded-xl bg-cream-50 border border-cream-300 px-4 py-3 text-sm space-y-2"
                >
                  {editingCatId === c.id ? (
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={editCatEmoji}
                        onChange={(e) => setEditCatEmoji(e.target.value)}
                        className="w-14 rounded-lg bg-white border border-cream-300 px-2 py-1 text-center"
                      />
                      <input
                        value={editCatName}
                        onChange={(e) => setEditCatName(e.target.value)}
                        className="flex-1 rounded-lg bg-white border border-cream-300 px-2.5 py-1"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveCategoryEdit(c)}
                        className="px-3 py-1 rounded-lg bg-tangerine-600 text-white text-xs font-bold"
                      >
                        儲存
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="px-2.5 py-1 rounded-lg bg-cream-200 text-xs font-bold"
                      >
                        取消
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="mr-1.5">{c.icon_emoji}</span>
                        <strong>{c.name}</strong>
                        <span className="text-xs text-espresso-500 ml-2 tabular-nums">
                          批准 {c.approved_count} · 待審 {c.pending_count}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveCategory(idx, -1)}
                          className="px-2 py-1 rounded-lg bg-cream-200 text-xs font-bold disabled:opacity-40"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => handleMoveCategory(idx, 1)}
                          className="px-2 py-1 rounded-lg bg-cream-200 text-xs font-bold disabled:opacity-40"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(c.id);
                            setEditCatName(c.name);
                            setEditCatEmoji(c.icon_emoji);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cream-200 text-xs font-bold"
                        >
                          編輯
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(c)}
                          className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 text-xs font-bold"
                        >
                          刪除
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <form
              onSubmit={handleCreateCategory}
              className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-3"
            >
              <h2 className="font-extrabold text-lg">新增分類</h2>
              <div className="flex gap-2">
                <input
                  value={newCatEmoji}
                  onChange={(e) => setNewCatEmoji(e.target.value)}
                  className="w-16 rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-center"
                />
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="分類名稱（如：睡前繪本）"
                  className="flex-1 rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-sm font-extrabold"
              >
                新增分類
              </button>
            </form>

            <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-3">
              <h2 className="font-extrabold text-lg">安全合併分類</h2>
              <select
                value={mergeSourceId}
                onChange={(e) => setMergeSourceId(e.target.value)}
                className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
              >
                <option value="">選擇要被合併的舊分類</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon_emoji} {c.name}
                  </option>
                ))}
              </select>
              <select
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className="w-full rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
              >
                <option value="">合併到目標分類</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon_emoji} {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleMergeCategories}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-espresso-900 text-sm font-extrabold"
              >
                執行安全合併
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rules Tab */}
      {tab === "rules" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddRule}
            className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-3"
          >
            <h2 className="font-extrabold text-base">新增定時抓片規則</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={ruleType}
                onChange={(e) =>
                  setRuleType(e.target.value as "channel" | "search_query")
                }
                className="rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
              >
                <option value="channel">指定官方頻道</option>
                <option value="search_query">主題關鍵字</option>
              </select>
              <input
                value={ruleTarget}
                onChange={(e) => setRuleTarget(e.target.value)}
                placeholder="@BlueyOfficialChannel 或 SciShow Kids"
                className="sm:col-span-2 rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
              />
              <select
                value={ruleCatId}
                onChange={(e) => setRuleCatId(e.target.value)}
                className="rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
              >
                <option value="">自動歸入分類...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon_emoji} {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
              <label className="flex items-center gap-2 text-xs font-bold">
                <span>最短秒數</span>
                <input
                  type="number"
                  min={30}
                  value={ruleMinSec}
                  onChange={(e) => setRuleMinSec(Number(e.target.value))}
                  className="w-24 rounded-xl bg-cream-50 border border-cream-300 px-2.5 py-1.5 text-sm tabular-nums"
                />
              </label>
              <input
                value={ruleExclude}
                onChange={(e) => setRuleExclude(e.target.value)}
                placeholder="排除關鍵字 (逗號分隔)"
                className="sm:col-span-2 rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-sm font-extrabold"
              >
                + 新增規則
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {rules.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-white border-2 border-cream-300 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-cream-200 text-xs font-bold">
                      {r.rule_type}
                    </span>
                    <strong className={r.is_enabled ? "" : "line-through opacity-50"}>
                      {r.target_value}
                    </strong>
                  </div>
                  <div className="text-xs text-espresso-500">
                    最短 {r.min_duration_sec}s · 排除：{r.exclude_keywords}
                    {r.last_run_at
                      ? ` · 上次執行：${new Date(r.last_run_at).toLocaleString()}`
                      : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/rules/${r.id}`, pin, {
                        method: "PATCH",
                        body: JSON.stringify({ is_enabled: !r.is_enabled }),
                      });
                      loadData();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      r.is_enabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-cream-200 text-espresso-500"
                    }`}
                  >
                    {r.is_enabled ? "已啟用" : "已暫停"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRunCuratorNow(r.id)}
                    className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-tangerine-700 text-xs font-extrabold"
                  >
                    立即執行
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminFetch(`/api/admin/rules/${r.id}`, pin, {
                        method: "DELETE",
                      });
                      loadData();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold"
                  >
                    刪除
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "blocked" && (
        <AdminBlockedTab
          blockedChannels={blockedChannels}
          pin={pin}
          onRefresh={loadData}
          onMessage={setStatusMsg}
        />
      )}

      {tab === "settings" && (
        <AdminSettingsTab
          settings={familySettings}
          pin={pin}
          onSaved={loadData}
          onMessage={setStatusMsg}
        />
      )}

      <QuickAddModal
        open={quickAddOpen}
        pin={pin}
        categories={categories}
        onClose={() => setQuickAddOpen(false)}
        onAdded={(msg) => {
          setStatusMsg(msg);
          loadData();
        }}
      />

      <VideoPreviewModal
        video={previewVideo}
        pin={pin}
        onClose={() => setPreviewVideo(null)}
        onStatusChange={async (ytId, st) => {
          await updateVideo(ytId, { status: st });
        }}
      />
    </div>
  );
}
