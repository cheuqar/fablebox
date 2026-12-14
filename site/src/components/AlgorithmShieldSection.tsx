import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ban, Check, Shield, Sparkles, TriangleAlert } from "lucide-react";

const WILD_FEED = [
  { title: "100 GIANT SURPRISE EGGS UNBOXING!!", tag: "Toy Commercial", tilt: -4 },
  { title: "AI DINOSAUR BOYFRIEND LOVE STORY", tag: "AI Slop", tilt: 3 },
  { title: "24H PRANK CHALLENGE GONE WRONG", tag: "Hyper Vlog", tilt: -2.5 },
  { title: "NEXT UP IN 3... 2... 1... SHORTS", tag: "Autoplay Trap", tilt: 4 },
];

const SAFE_SHELF = [
  { title: "Bluey: Magic Xylophone", tag: "Official BBC", mins: "7:28" },
  { title: "Numberblocks: Number Mystery", tag: "BBC CBeebies", mins: "5:00" },
  { title: "SciShow Kids: Every Kind of Volcano", tag: "STEM Science", mins: "4:40" },
  { title: "Alphablocks: Learn to Read", tag: "Phonics", mins: "6:00" },
];

export function AlgorithmShieldSection() {
  const [shieldOn, setShieldOn] = useState(true);

  return (
    <section
      id="shield"
      className="relative py-24 sm:py-28 bg-cream-200 border-y-2 border-cream-300 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-espresso-900">
              Flip the switch on{" "}
              <span className="text-tangerine-600">algorithm chaos.</span>
            </h2>
            <p className="text-lg font-semibold text-espresso-700 leading-relaxed">
              Regular YouTube optimizes for clicks and watch-time streaks. FableBox enforces
              a hard SQLite whitelist and permanent channel blacklist at the API layer —
              unapproved video IDs receive HTTP <code className="font-mono text-sm bg-cream-50 px-1.5 py-0.5 rounded border border-cream-300">403</code>.
            </p>
          </div>

          {/* Interactive Toggle Switch */}
          <div className="inline-flex items-center p-1.5 rounded-2xl bg-cream-50 border-2 border-cream-300 shadow-storybook self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setShieldOn(false)}
              className={`px-4 py-2.5 rounded-xl text-sm font-extrabold transition-all flex items-center gap-2 ${
                !shieldOn
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-espresso-700 hover:bg-cream-200"
              }`}
            >
              <TriangleAlert className="w-4 h-4" />
              <span>Regular YouTube</span>
            </button>
            <button
              type="button"
              onClick={() => setShieldOn(true)}
              className={`px-4 py-2.5 rounded-xl text-sm font-extrabold transition-all flex items-center gap-2 ${
                shieldOn
                  ? "bg-tangerine-600 text-white shadow-sm"
                  : "text-espresso-700 hover:bg-cream-200"
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>FableBox Shield ON</span>
            </button>
          </div>
        </div>

        {/* Interactive Stage */}
        <div className="relative rounded-[32px] bg-cream-50 border-2 border-cream-300 shadow-storybook-lg p-6 sm:p-10 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Animated SVG Shield Emblem */}
            <div className="lg:col-span-4 flex flex-col items-center text-center space-y-4">
              <motion.div
                animate={{
                  scale: shieldOn ? [1, 1.05, 1] : 0.92,
                  rotate: shieldOn ? 0 : -6,
                }}
                transition={{ duration: 0.45 }}
                className="relative w-40 h-40 flex items-center justify-center"
              >
                <svg viewBox="0 0 180 180" className="w-full h-full" aria-hidden="true">
                  <motion.circle
                    cx="90"
                    cy="90"
                    r="78"
                    stroke={shieldOn ? "#F59E0B" : "#E11D48"}
                    strokeWidth="3"
                    strokeDasharray="10 10"
                    fill="none"
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 22, ease: "linear" }}
                    style={{ transformOrigin: "90px 90px" }}
                  />
                  <path
                    d="M90 22 L144 44 V88 C144 126 121 151 90 162 C59 151 36 126 36 88 V44 L90 22 Z"
                    fill={shieldOn ? "#EA580C" : "#FFE4E6"}
                    stroke={shieldOn ? "#2B2118" : "#E11D48"}
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />
                  {shieldOn ? (
                    <path
                      d="M66 92 L82 108 L116 72"
                      stroke="#FFFDF8"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  ) : (
                    <path
                      d="M68 68 L112 112 M112 68 L68 112"
                      stroke="#E11D48"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </motion.div>

              <div>
                <h3 className="font-display font-extrabold text-2xl text-espresso-900">
                  {shieldOn ? "100% Parent-Approved Shelf" : "Unfiltered Recommendation Wall"}
                </h3>
                <p className="text-sm font-semibold text-espresso-500 mt-1 max-w-xs">
                  {shieldOn
                    ? "No search bar. No Shorts. No end-screen traps. Blocked channels stay banned permanently."
                    : "One tap after a safe cartoon leads straight into toy unboxings, AI slop, and infinite Shorts."}
                </p>
              </div>
            </div>

            {/* Morphing 4-Card Showcase */}
            <div className="lg:col-span-8">
              <AnimatePresence mode="wait">
                {shieldOn ? (
                  <motion.div
                    key="safe"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -18 }}
                    transition={{ duration: 0.3 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    {SAFE_SHELF.map((item, i) => (
                      <motion.div
                        key={item.title}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.06 }}
                        whileHover={{ y: -4, scale: 1.02 }}
                        className="rounded-2xl bg-cream-100 border-2 border-cream-300 p-4 flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div className="space-y-1 min-w-0">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-meadow-100 text-meadow-500 text-[11px] font-extrabold">
                            <Check className="w-3 h-3" />
                            {item.tag}
                          </span>
                          <div className="font-display font-extrabold text-base text-espresso-900 truncate">
                            {item.title}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-espresso-900 text-cream-50 text-xs font-bold tabular-nums flex-shrink-0">
                          {item.mins}
                        </span>
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.div
                    key="wild"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -18 }}
                    transition={{ duration: 0.3 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    {WILD_FEED.map((item, i) => (
                      <motion.div
                        key={item.title}
                        initial={{ opacity: 0, rotate: item.tilt * 2 }}
                        animate={{ opacity: 1, rotate: item.tilt }}
                        transition={{ delay: i * 0.05 }}
                        className="rounded-2xl bg-rose-50 border-2 border-rose-300 p-4 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">
                            <Ban className="w-3 h-3" />
                            {item.tag}
                          </span>
                          <div className="font-display font-extrabold text-sm text-rose-950 line-clamp-2">
                            {item.title}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Deflected Red-Flag Badges */}
              <div className="mt-6 pt-5 border-t border-cream-300 flex flex-wrap items-center gap-2 text-xs font-extrabold">
                <span className="text-espresso-500 mr-1">Blocked at source:</span>
                {["YouTube Shorts", "Toy Unboxing", "AI Cartoon Slop", "Autoplay Walls", "Pre-Roll Ads"].map(
                  (label) => (
                    <span
                      key={label}
                      className="px-3 py-1 rounded-full bg-cream-200 border border-cream-300 text-espresso-700 inline-flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3 text-tangerine-600" />
                      {label}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
