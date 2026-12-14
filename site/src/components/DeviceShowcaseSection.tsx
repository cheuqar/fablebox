import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, ShieldCheck, Smartphone, SlidersHorizontal, Tv } from "lucide-react";

interface DeviceSurface {
  id: string;
  label: string;
  icon: typeof Tv;
  headline: string;
  description: string;
  highlights: string[];
  image: string;
  badge: string;
}

const SURFACES: DeviceSurface[] = [
  {
    id: "tv",
    label: "Google TV / Android TV",
    icon: Tv,
    headline: "Native 1080p Media3 ExoPlayer with zero end-screen walls",
    description:
      "The Kotlin shell wraps /tv in a full-screen WebView and hands playback to native Media3 ExoPlayer with MergingMediaSource 1080p audio+video, D-pad seek controls, 320×180 Leanback banner, and automatic watch-time logging.",
    highlights: [
      "Returns straight to the approved shelf when an episode ends",
      "Press MENU anytime to edit your Mac/server LAN address",
      "Zero APK rebuild needed when YouTube updates — just update yt-dlp",
    ],
    image: "/images/fablebox-banner.jpg",
    badge: "LEANBACK_LAUNCHER",
  },
  {
    id: "android15",
    label: "Android 15+ Phone & Tablet",
    icon: Smartphone,
    headline: "Built for Android 15 (API 35+) phones, foldables & tablets",
    description:
      "Ships with Predictive Back gestures (OnBackPressedDispatcher), edge-to-edge display cutout insets, seamless portrait/landscape rotation, and a discreet long-press server settings button toddlers won't open by accident.",
    highlights: [
      "16 KB page-size safe pure Kotlin & AndroidX dependencies",
      "Predictive swipe-back reports exact watched seconds cleanly",
      "Auto-connects to 10.0.2.2:3000/tv on Android Emulators",
    ],
    image: "/images/hero-livingroom.jpg",
    badge: "API 35 Verified",
  },
  {
    id: "admin",
    label: "Parent Control Center",
    icon: SlidersHorizontal,
    headline: "Paste a YouTube link, preview ad-free, approve in one tap",
    description:
      "Open /admin from any phone on home Wi-Fi behind a rate-limited PIN. Inspect YouTube URLs automatically, preview pending clips without ads, batch-approve or recategorize, reorder shelves, and inspect 7-day watch charts.",
    highlights: [
      "Instant Shorts & channel-blacklist warnings before adding",
      "One-click +15m / +30m bonus time & bedtime schedule controls",
      "Copyable Claude Desktop & Gemini CLI MCP JSON snippet",
    ],
    image: "/images/ai-curator-workshop.jpg",
    badge: "Mobile-First /admin",
  },
  {
    id: "lan",
    label: "Zero-Config LAN Proxy",
    icon: Globe,
    headline: "One ./scripts/dev.sh command for your entire home Wi-Fi",
    description:
      "Next.js proxies /api/* and /health directly to FastAPI on 127.0.0.1:8000. Phones, tablets, and Google TV boxes only ever need your host machine's :3000 address — no CORS wrestling or baked IP addresses.",
    highlights: [
      "SQLite WAL mode lets FastAPI, APScheduler & MCP run concurrently",
      "Signed YouTube URL expire= clamping prevents mid-episode drops",
      "Optional browser cookies support for residential yt-dlp stability",
    ],
    image: "/images/bedtime-starlight.jpg",
    badge: "Self-Hosted LAN",
  },
];

export function DeviceShowcaseSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = SURFACES[activeIdx];

  return (
    <section
      id="devices"
      className="relative py-24 sm:py-28 bg-cream-200 border-y-2 border-cream-300 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-espresso-900">
            One living-room brain.{" "}
            <span className="text-tangerine-600">Every family screen.</span>
          </h2>
          <p className="text-lg font-semibold text-espresso-700">
            Click a surface to inspect how FableBox adapts across Google TV, Android 15+
            handhelds, and your phone&rsquo;s Parent Control Center.
          </p>
        </div>

        {/* Surface Selector Tabs */}
        <div className="flex flex-wrap gap-2.5">
          {SURFACES.map((surface, idx) => {
            const Icon = surface.icon;
            const active = idx === activeIdx;
            return (
              <button
                key={surface.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-extrabold border-2 transition-all ${
                  active
                    ? "bg-tangerine-600 text-white border-tangerine-600 shadow-storybook-amber -translate-y-0.5"
                    : "bg-cream-50 text-espresso-700 border-cream-300 hover:bg-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{surface.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3D Perspective Morph Card */}
        <div className="perspective-1200">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, rotateY: 10, scale: 0.97 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: -10, scale: 0.97 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-[32px] bg-cream-50 border-2 border-cream-300 shadow-storybook-lg p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-6 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-tangerine-700 text-xs font-extrabold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {current.badge}
                </span>

                <h3 className="font-display font-extrabold text-3xl text-espresso-900 leading-tight">
                  {current.headline}
                </h3>

                <p className="text-base font-semibold text-espresso-700 leading-relaxed">
                  {current.description}
                </p>

                <ul className="space-y-2.5 pt-1">
                  {current.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-start gap-2.5 text-sm font-bold text-espresso-900"
                    >
                      <span className="w-5 h-5 rounded-full bg-meadow-100 text-meadow-500 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs">
                        ✓
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6">
                <motion.div
                  whileHover={{ scale: 1.02, rotateZ: -0.6 }}
                  className="rounded-3xl overflow-hidden border-2 border-cream-300 shadow-storybook bg-espresso-900"
                >
                  <img
                    src={current.image}
                    alt={current.label}
                    className="w-full aspect-video object-cover"
                    loading="lazy"
                  />
                </motion.div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
