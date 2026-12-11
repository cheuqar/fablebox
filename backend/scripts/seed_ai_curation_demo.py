"""
模擬 AI 助理（Gemini / Claude）透過 MCP Server 操作家長後台的完整測試腳本。
涵蓋：
1. 建立 4 個適合 4–6 歲兒童的分類
2. 加入 14 條已核實的官方優質影片（Bluey、Peppa Pig、BBC Numberblocks/Alphablocks、SciShow Kids、BBC Andy's Dinosaur Adventures）
3. 模擬攔截 3 條不符合內容政策的反面教材（玩具開箱、AI 農場片/男女朋友不當主題、無營養真人片）並拉黑頻道
4. 測試分類整理與 MCP 查詢
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import mcp_server

SAFE_CATEGORIES = [
    {"name": "Bluey 家庭日常", "icon_emoji": "🐶", "sort_order": 1},
    {"name": "Peppa Pig 故事", "icon_emoji": "🐷", "sort_order": 2},
    {"name": "BBC 數學與拼音", "icon_emoji": "🔢", "sort_order": 3},
    {"name": "STEM 科學探索", "icon_emoji": "🔬", "sort_order": 4},
]

CURATED_VIDEOS = [
    # Bluey
    {
        "youtube_id": "vAdXLDVkjVA",
        "title": "Bluey: Yoga Ball (學習表達個人界線)",
        "channel_id": "UCVzLLZkDuFGAE2BGdBuBNBg",
        "channel_name": "Bluey - Official Channel (BBC Studios)",
        "duration_sec": 420,
        "category": "Bluey 家庭日常",
        "status": "approved",
        "curation_note": "官方 BBC Studios 頻道全集。教導小朋友用溫和堅定方式表達界線，無商業玩具推銷。",
    },
    {
        "youtube_id": "xWyjy7SyirA",
        "title": "Bluey: Keepy Uppy (氣球親子互動遊戲)",
        "channel_id": "UC_DisneyJr_Official",
        "channel_name": "Disney Jr.",
        "duration_sec": 420,
        "category": "Bluey 家庭日常",
        "status": "approved",
        "curation_note": "官方授權全集（S1E3）。溫馨家庭遊戲，節奏舒緩適合 4-6 歲。",
    },
    {
        "youtube_id": "P1nydF443xM",
        "title": "Bluey: Magic Xylophone (學習輪流與分享)",
        "channel_id": "UC_DisneyJr_Official",
        "channel_name": "Disney Jr.",
        "duration_sec": 448,
        "category": "Bluey 家庭日常",
        "status": "approved",
        "curation_note": "官方授權全集（S1E1）。示範姊妹間如何輪流玩遊戲，具正向情緒教育價值。",
    },
    # Peppa Pig
    {
        "youtube_id": "782hVzRltxU",
        "title": "Peppa Pig Explores A Cave (洞穴探險故事)",
        "channel_id": "UCAOtE1V7Ots4DjM8JLlrYgg",
        "channel_name": "Peppa Pig Official Channel",
        "duration_sec": 300,
        "category": "Peppa Pig 故事",
        "status": "approved",
        "curation_note": "官方動畫故事（非玩具定格動畫），激發探索大自然的好奇心。",
    },
    {
        "youtube_id": "JPcOeMJnCzc",
        "title": "Peppa Pig: Fruit (認識水果與健康飲食)",
        "channel_id": "UCAOtE1V7Ots4DjM8JLlrYgg",
        "channel_name": "Peppa Pig Official Channel",
        "duration_sec": 300,
        "category": "Peppa Pig 故事",
        "status": "approved",
        "curation_note": "官方頻道健康飲食主題動畫，對白清晰易明。",
    },
    # BBC Numberblocks & Alphablocks
    {
        "youtube_id": "Bo6lJrdeAfM",
        "title": "Numberblocks: Can You Solve this Number Mystery?",
        "channel_id": "UCPlwvN0w4qFSP1FllALB92w",
        "channel_name": "Numberblocks (BBC CBeebies)",
        "duration_sec": 300,
        "category": "BBC 數學與拼音",
        "status": "approved",
        "curation_note": "BBC CBeebies 官方出品。以數字推理故事建立 4-6 歲加減數感。",
    },
    {
        "youtube_id": "GQ6B7hwlJio",
        "title": "Numberblocks: One Thousand and One (S4E29)",
        "channel_id": "UCPlwvN0w4qFSP1FllALB92w",
        "channel_name": "Numberblocks (BBC CBeebies)",
        "duration_sec": 300,
        "category": "BBC 數學與拼音",
        "status": "approved",
        "curation_note": "BBC 官方全集，直觀展示十進制與位值概念。",
    },
    {
        "youtube_id": "geJRaOulcqU",
        "title": "Numberblocks: More to Explore! (S4E27)",
        "channel_id": "UCPlwvN0w4qFSP1FllALB92w",
        "channel_name": "Numberblocks (BBC CBeebies)",
        "duration_sec": 300,
        "category": "BBC 數學與拼音",
        "status": "approved",
        "curation_note": "BBC 官方全集，用積木陣列啟蒙早期乘法與圖形規律。",
    },
    {
        "youtube_id": "5m4ytgaV0x4",
        "title": "Alphablocks: Wish (S3E1 自然拼讀全集)",
        "channel_id": "UC_qs3c0ehDvZkbiEbOj6Drg",
        "channel_name": "Alphablocks (BBC CBeebies)",
        "duration_sec": 300,
        "category": "BBC 數學與拼音",
        "status": "approved",
        "curation_note": "BBC CBeebies 官方英語 Phonics 節目，幫助 4-6 歲掌握拼字規律。",
    },
    {
        "youtube_id": "qPCbB-gH2Ew",
        "title": "Alphablocks: Learn to Read (基礎發音合集)",
        "channel_id": "UC_qs3c0ehDvZkbiEbOj6Drg",
        "channel_name": "Alphablocks (BBC CBeebies)",
        "duration_sec": 360,
        "category": "BBC 數學與拼音",
        "status": "approved",
        "curation_note": "BBC 官方拼音訓練，無雜訊與彈窗干擾。",
    },
    # STEM
    {
        "youtube_id": "joq-IUFNkrw",
        "title": "Explore the Solar System: The Rocky Planets",
        "channel_id": "UCRxPTb43c1N2h6i8B6aP8ig",
        "channel_name": "SciShow Kids",
        "duration_sec": 260,
        "category": "STEM 科學探索",
        "status": "approved",
        "curation_note": "優質兒童 STEM 頻道，清楚介紹水星、金星、地球與火星，無商業置入。",
    },
    {
        "youtube_id": "0jKoOUZ1GBM",
        "title": "Every Kind of Volcano | SciShow Kids",
        "channel_id": "UCRxPTb43c1N2h6i8B6aP8ig",
        "channel_name": "SciShow Kids",
        "duration_sec": 280,
        "category": "STEM 科學探索",
        "status": "approved",
        "curation_note": "依 NGSS 幼兒科學標準製作，淺白解釋不同種類的火山。",
    },
    {
        "youtube_id": "8qdYCpSW2eY",
        "title": "The Biggest Volcano Ever is in Space! (火星奧林帕斯山)",
        "channel_id": "UCRxPTb43c1N2h6i8B6aP8ig",
        "channel_name": "SciShow Kids",
        "duration_sec": 290,
        "category": "STEM 科學探索",
        "status": "approved",
        "curation_note": "連結地球地質與太空探索，激發 4-6 歲科學提問能力。",
    },
    {
        "youtube_id": "UJPHtE3V38Y",
        "title": "Andy's Dinosaur Adventures: Dinosaurs (BBC 恐龍科普)",
        "channel_id": "UC_AndysAdventures_BBC",
        "channel_name": "Andy's Amazing Adventures (BBC Studios)",
        "duration_sec": 540,
        "category": "STEM 科學探索",
        "status": "approved",
        "curation_note": "BBC Studios 官方兒童自然科普節目，真實博物館背景結合高品質動畫，非低質真人片。",
    },
]

REJECTED_TEST_CASES = [
    {
        "youtube_id": "rej_toy_001",
        "title": "BLUEY SECRET ROOM! Best Pretend Play with Bluey Toys",
        "channel_id": "UC_fake_toy_channel",
        "channel_name": "Toy Play Pretend Channel",
        "duration_sec": 520,
        "reason": "違反內容守則：非官方玩具推銷／扮家家酒影片，易誘導消費。",
    },
    {
        "youtube_id": "rej_ai_002",
        "title": "Baby Dinosaur Boyfriend & Girlfriend Love Story (AI Animation)",
        "channel_id": "UC_ai_slop_farm",
        "channel_name": "AI Kids Cartoon Farm",
        "duration_sec": 240,
        "reason": "違反內容守則：AI 生成低質農場片 + 含不適合 4-6 歲之男女朋友戀愛概念。",
    },
    {
        "youtube_id": "rej_vlog_003",
        "title": "100 Giant Surprise Eggs Unboxing Challenge!!",
        "channel_id": "UC_low_nutrition_vlog",
        "channel_name": "Hyper Kid Vlog",
        "duration_sec": 610,
        "reason": "違反內容守則：無營養真人玩具開箱、過度刺激剪輯。",
    },
]


def run_demo() -> dict:
    cat_map = {}
    for c in SAFE_CATEGORIES:
        created = mcp_server.upsert_category(**c)
        cat_map[c["name"]] = created["id"]

    # 1. 加入 14 條已審核優質片
    payload = []
    for v in CURATED_VIDEOS:
        item = {k: val for k, val in v.items() if k != "category"}
        item["category_id"] = cat_map[v["category"]]
        payload.append(item)
    add_result = mcp_server.add_curated_videos(payload)

    # 2. 模擬 AI 審查反面教材：先入 pending，再透過 MCP Ban 片及拉黑頻道
    rej_payload = [
        {
            "youtube_id": r["youtube_id"],
            "title": r["title"],
            "channel_id": r["channel_id"],
            "channel_name": r["channel_name"],
            "duration_sec": r["duration_sec"],
            "category_id": cat_map["Bluey 家庭日常"],
            "status": "pending",
            "curation_note": "待 AI 內容安全審查",
        }
        for r in REJECTED_TEST_CASES
    ]
    mcp_server.add_curated_videos(rej_payload)

    banned_channels = []
    for r in REJECTED_TEST_CASES:
        mcp_server.update_videos([
            {"youtube_id": r["youtube_id"], "status": "banned", "curation_note": r["reason"]}
        ])
        b = mcp_server.ban_channel(
            channel_id=r["channel_id"],
            channel_name=r["channel_name"],
            reason=r["reason"],
        )
        banned_channels.append(b)

    return {
        "categories": mcp_server.list_categories(),
        "approved_added": add_result["added_count"],
        "approved_total": len(mcp_server.list_videos(status="approved", limit=100)),
        "banned_total": len(mcp_server.list_videos(status="banned", limit=100)),
        "banned_channels": banned_channels,
    }


if __name__ == "__main__":
    summary = run_demo()
    print(f"AI MCP Curation Demo Complete: {summary['approved_total']} approved, {summary['banned_total']} banned.")
    for c in summary["categories"]:
        print(f"  - {c['icon_emoji']} {c['name']}: {c['approved_count']} approved")
