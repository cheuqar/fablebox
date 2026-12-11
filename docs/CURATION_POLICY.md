# Kids Content Curation & Review Policy (Ages 4–6)

This document serves as the shared content standard for both AI assistants (searching and reviewing via the MCP Server `curation://policy` resource) and the Parent Control Center (`/admin`).

## 1. Whitelist Preferences (Prioritize)
- **Official Trusted Brands & Public Broadcasters**: BBC Studios / CBeebies (*Numberblocks*, *Alphablocks*, *Andy's Dinosaur Adventures*), official *Bluey*, official *Peppa Pig* (animated stories), *SciShow Kids*, etc.
- **Educational & Social-Emotional Value**: Emotional regulation, sharing and manners, early numeracy and logic, English phonics, and STEM curiosity (dinosaurs, space, volcanoes, nature).
- **Audio-Visual Quality**: Calm pacing, complete episodes (typically 4–10 minutes), free of frantic jump-cuts or jarring sound effects.

## 2. Strict Filtering & Permanent Blacklist (Red Lines)
- **Toy Commercials & Unboxing**: Any consumer-driven unboxing or pretend-play toy channels (e.g., unofficial *Pretend Play with Toys*, *Surprise Eggs*).
- **Low-Nutrition Live-Action Vlogs**: Exaggerated facial thumbnails, pranks, or hyper-stimulating challenge videos with no educational value.
- **AI-Generated Slop (AI Slop)**: Bizarre visuals, incoherent plots, or mass-produced clickbait AI animations.
- **Age-Inappropriate Themes**: Any content involving "boyfriend / girlfriend" romance, jealousy, violent pranks, or horror parodies.

## 3. Reference AI MCP Curation Set (14 Approved + 3 Banned)

### Approved Episodes (14 Total)
| Category | Video Title | Official Channel | YouTube ID |
| :--- | :--- | :--- | :--- |
| Bluey Family Time | Yoga Ball (Personal Boundaries) | Bluey - Official Channel | `vAdXLDVkjVA` |
| Bluey Family Time | Keepy Uppy (Balloon Game) | Disney Jr. | `xWyjy7SyirA` |
| Bluey Family Time | Magic Xylophone (Taking Turns & Sharing) | Disney Jr. | `P1nydF443xM` |
| Peppa Pig Stories | Peppa Pig Explores A Cave | Peppa Pig Official Channel | `782hVzRltxU` |
| Peppa Pig Stories | Peppa Pig: Fruit | Peppa Pig Official Channel | `JPcOeMJnCzc` |
| BBC Math & Phonics | Numberblocks: Can You Solve this Number Mystery? | Numberblocks (BBC CBeebies) | `Bo6lJrdeAfM` |
| BBC Math & Phonics | Numberblocks: One Thousand and One (S4E29) | Numberblocks (BBC CBeebies) | `GQ6B7hwlJio` |
| BBC Math & Phonics | Numberblocks: More to Explore! (S4E27) | Numberblocks (BBC CBeebies) | `geJRaOulcqU` |
| BBC Math & Phonics | Alphablocks: Wish (S3E1) | Alphablocks (BBC CBeebies) | `5m4ytgaV0x4` |
| BBC Math & Phonics | Alphablocks: Learn to Read | Alphablocks (BBC CBeebies) | `qPCbB-gH2Ew` |
| STEM Science | Explore the Solar System: The Rocky Planets | SciShow Kids | `joq-IUFNkrw` |
| STEM Science | Every Kind of Volcano | SciShow Kids | `0jKoOUZ1GBM` |
| STEM Science | The Biggest Volcano Ever is in Space! | SciShow Kids | `8qdYCpSW2eY` |
| STEM Science | Andy's Dinosaur Adventures: Dinosaurs | Andy's Amazing Adventures (BBC) | `UJPHtE3V38Y` |

### Blocked & Channel-Banned Test Cases (3 Total)
1. `rej_toy_001` — Unofficial Bluey toy pretend-play channel (commercial toy promotion) -> **Video banned + channel blacklisted**.
2. `rej_ai_002` — AI-generated dinosaur "boyfriend & girlfriend" story (AI slop + age-inappropriate romance theme) -> **Video banned + channel blacklisted**.
3. `rej_vlog_003` — 100 Giant Surprise Eggs unboxing challenge (low-nutrition hyper-edited vlog) -> **Video banned + channel blacklisted**.
