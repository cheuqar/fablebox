"use client";

import { useState } from "react";
import { adminFetch, BlockedChannel } from "@/lib/api";

interface AdminBlockedTabProps {
  blockedChannels: BlockedChannel[];
  pin: string;
  onRefresh: () => void;
  onMessage: (msg: string) => void;
}

export function AdminBlockedTab({
  blockedChannels,
  pin,
  onRefresh,
  onMessage,
}: AdminBlockedTabProps) {
  const [channelId, setChannelId] = useState("");
  const [channelName, setChannelName] = useState("");
  const [reason, setReason] = useState("");

  const handleManualBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelId.trim()) return;
    await adminFetch("/api/admin/blocked-channels", pin, {
      method: "POST",
      body: JSON.stringify({
        channel_id: channelId.trim(),
        channel_name: channelName.trim(),
        reason: reason.trim() || "家長手動封鎖",
      }),
    });
    setChannelId("");
    setChannelName("");
    setReason("");
    onMessage("已加入永久黑名單");
    onRefresh();
  };

  const handleUnban = async (id: string, name: string) => {
    if (!confirm(`確定將「${name || id}」移出黑名單？`)) return;
    await adminFetch(`/api/admin/blocked-channels/${encodeURIComponent(id)}`, pin, {
      method: "DELETE",
    });
    onMessage(`已將頻道 ${name || id} 移出黑名單`);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleManualBan}
        className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          value={channelId}
          onChange={(e) => setChannelId(e.target.value)}
          placeholder="Channel ID (如 UC...)"
          className="rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
        />
        <input
          value={channelName}
          onChange={(e) => setChannelName(e.target.value)}
          placeholder="頻道名稱（選填）"
          className="rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
        />
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="封鎖原因（如：開箱誘導消費）"
          className="rounded-xl bg-cream-50 border border-cream-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold"
        >
          加入永久黑名單
        </button>
      </form>

      <div className="rounded-2xl bg-white border-2 border-cream-300 shadow-storybook-sm p-5 space-y-3">
        <h2 className="font-extrabold text-base">
          已封鎖頻道清單（{blockedChannels.length}）
        </h2>
        {blockedChannels.length === 0 ? (
          <p className="text-sm text-espresso-500 py-6 text-center">
            目前沒有封鎖頻道。
          </p>
        ) : (
          <div className="space-y-2.5">
            {blockedChannels.map((ch) => (
              <div
                key={ch.channel_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream-50 border border-cream-300 p-3.5"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-extrabold text-sm text-espresso-900">
                    {ch.channel_name || ch.channel_id}
                    <span className="ml-2 text-xs font-mono text-espresso-500">
                      {ch.channel_id}
                    </span>
                  </div>
                  <div className="text-xs text-rose-700 font-semibold">
                    {ch.reason || "未填寫原因"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnban(ch.channel_id, ch.channel_name)}
                  className="px-3.5 py-1.5 rounded-xl bg-cream-200 hover:bg-cream-300 text-espresso-800 text-xs font-bold"
                >
                  解除封鎖
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
