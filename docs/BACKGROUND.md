# Project Background & Motivation

## 1. Core Pain Points

Even when a family subscribes to **YouTube Premium** (ad-free), using the official YouTube or YouTube Kids app on Google TV or a tablet with young children still creates serious problems:
- **Runaway Recommendation Algorithms**: Once an episode finishes, Autoplay or "Related Videos" immediately surface toy unboxings, hyper-edited influencer vlogs, or "Elsagate-style" pseudo-kids content.
- **Inflexible Whitelisting**: YouTube Kids' manual approval flow is tedious, and high-quality educational channels (such as natural science documentaries or phonics lessons not flagged as *Made for Kids*) are difficult to organize cleanly.
- **No AI-Assisted Curation**: Busy parents rarely have time every week to manually search, filter out Shorts, inspect channels, and maintain tidy categories.

## 2. Target Solution

Build a **self-hosted, whitelist-first, AI-assisted** family television system:
1. **Kids TV Surface (`/tv` & Android 15+ / Google TV Shell)**: Displays only parent-approved (`approved`) episodes in large, tactile storybook rows with full D-pad and touch navigation—zero ads, zero search bar, zero end-screen recommendations, plus daily screen-time and bedtime locks.
2. **Scheduled Curation Jobs**: Automatically fetches new candidates based on parent-defined channels or search queries (such as *Bluey* or *Numberblocks*), filtering out Shorts, live streams, and excluded keywords into the `pending` review queue.
3. **Permanent Blacklist Enforcement**: Banned videos and channels are persisted in SQLite so neither scheduled jobs nor AI MCP tools can ever re-add them.
4. **AI-Driven Parent Co-Curation (MCP Server v2)**: Parents can ask Gemini, Claude, or Cursor in natural language to search YouTube, follow the family's `curation://policy` rules, batch-add curated episodes, rewrite titles, ban noisy channels, and merge categories.

## 3. Open-Source Inspirations

During initial design, we studied and drew inspiration from the following open-source projects:
- **Pickwick** (`itcon-pty-au/pickwick`): Pure whitelist-only Google TV player and zero-algorithm philosophy.
- **FilterTube** (`varshneydevansh/FilterTube`): Android TV remote-first navigation and PIN lock patterns.
- **brainrotguard** (`GHJJ123/brainrotguard`): Python FastAPI parent review backend and channel allow/blocklist logic.
- **KidTube** (`SecFathy/KidTube`): PIN-protected parent management UI and kid-friendly layout.
