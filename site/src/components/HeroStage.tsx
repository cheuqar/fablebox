import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Github,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  X,
} from "lucide-react";

interface DemoEpisode {
  id: string;
  category: string;
  title: string;
  channel: string;
  duration: string;
  badge: string;
  accent: string;
  bgGradient: string;
  note: string;
}

const DEMO_EPISODES: DemoEpisode[] = [
  {
    id: "vAdXLDVkjVA",
    category: "Bluey Family",
    title: "Yoga Ball — Gentle Boundaries",
    channel: "Bluey Official (BBC Studios)",
    duration: "7:00",
    badge: "Ages 4–6",
    accent: "#38A3D1",
    bgGradient: "from-sky-400 via-cyan-500 to-blue-600",
    note: "Official full episode teaching kids how to express boundaries kindly.",
  },
  {
    id: "GQ6B7hwlJio",
    category: "BBC Math",
    title: "Numberblocks: One Thousand and One",
    channel: "Numberblocks (BBC CBeebies)",
    duration: "5:00",
    badge: "Numeracy",
    accent: "#EA580C",
    bgGradient: "from-amber-400 via-orange-500 to-rose-500",
    note: "Visual place-value storytelling with zero frantic cuts or ads.",
  },
  {
    id: "joq-IUFNkrw",
    category: "STEM Science",
    title: "Explore the Solar System: Rocky Planets",
    channel: "SciShow Kids",
    duration: "4:20",
    badge: "STEM",
    accent: "#C2410C",
    bgGradient: "from-amber-600 via-orange-700 to-stone-800",
    note: "Calm preschool astronomy aligned with early science standards.",
  },
  {
    id: "UJPHtE3V38Y",
    category: "STEM Science",
    title: "Andy's Dinosaur Adventures",
    channel: "BBC Studios Kids",
    duration: "9:00",
    badge: "Museum",
    accent: "#2E9E6B",
    bgGradient: "from-emerald-500 via-teal-600 to-cyan-700",
    note: "Real natural-history museum sets blended with warm animation.",
  },
];

export function HeroStage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Parallax layers on scroll
  const backdropY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const starLayerY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const tvStageY = useTransform(scrollYProgress, [0, 1], [0, 55]);

  // 3D Mouse tilt springs for the TV stage
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [8, -8]), {
    stiffness: 150,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 150,
    damping: 22,
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const selected = DEMO_EPISODES[selectedIdx];

  const moveSelection = useCallback((delta: number) => {
    setPlaying(false);
    setProgress(0);
    setSelectedIdx((i) => (i + delta + DEMO_EPISODES.length) % DEMO_EPISODES.length);
  }, []);

  // Live simulated ad-free playback progress that auto-returns to shelf (zero autoplay!)
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setPlaying(false);
          return 0;
        }
        return p + 4;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [playing]);

  // Let visitors use real keyboard arrows when hero is in view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (window.scrollY > 520) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        moveSelection(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveSelection(-1);
      } else if (e.key === "Enter" && !playing) {
        e.preventDefault();
        setPlaying(true);
        setProgress(0);
      } else if (e.key === "Escape" && playing) {
        e.preventDefault();
        setPlaying(false);
        setProgress(0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moveSelection, playing]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative pt-24 pb-20 lg:pt-28 lg:pb-28 overflow-hidden bg-gradient-to-b from-cream-100 via-cream-50 to-cream-200"
    >
      {/* Parallax Sunlit Background Diorama + SVG Sunbeams */}
      <motion.div
        style={{ y: backdropY }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src="/images/hero-livingroom.jpg"
          alt=""
          className="w-full h-full object-cover opacity-20 mix-blend-multiply scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-cream-100/70 via-cream-50/60 to-cream-200" />
      </motion.div>

      {/* Parallax Floating SVG Storybook Stars & Clouds */}
      <motion.svg
        style={{ y: starLayerY }}
        aria-hidden="true"
        viewBox="0 0 1440 700"
        className="pointer-events-none absolute inset-x-0 top-0 w-full h-[700px] opacity-80"
        fill="none"
      >
        <path
          d="M120 140 Q150 110 190 130 Q225 100 265 132 Q295 132 295 160 Q295 186 260 186 L130 186 Q95 186 95 162 Q95 142 120 140 Z"
          fill="#FFFDF8"
          stroke="#EEDBC0"
          strokeWidth="3"
        />
        <path
          d="M1160 110 Q1190 80 1230 100 Q1268 72 1306 104 Q1336 104 1336 130 Q1336 156 1302 156 L1172 156 Q1138 156 1138 134 Q1138 112 1160 110 Z"
          fill="#FFFDF8"
          stroke="#EEDBC0"
          strokeWidth="3"
        />
        <g className="animate-twinkle" style={{ transformOrigin: "360px 110px" }}>
          <path
            d="M360 92 L365 105 L378 110 L365 115 L360 128 L355 115 L342 110 L355 105 Z"
            fill="#F59E0B"
          />
        </g>
        <g
          className="animate-twinkle"
          style={{ transformOrigin: "1080px 180px", animationDelay: "1.1s" }}
        >
          <path
            d="M1080 160 L1086 174 L1100 180 L1086 186 L1080 200 L1074 186 L1060 180 L1074 174 Z"
            fill="#EA580C"
          />
        </g>
      </motion.svg>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 space-y-6"
          >
            <h1 className="font-display font-extrabold text-5xl sm:text-6xl xl:text-[64px] leading-[1.03] tracking-[-0.03em] text-espresso-900">
              Storybook TV.{" "}
              <span className="text-tangerine-600">Zero rabbit holes.</span>
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-espresso-700 leading-relaxed max-w-xl">
              FableBox turns YouTube into a sunlit, whitelist-only television for
              Google TV and Android 15+. Curated by parents &amp; AI via MCP — with
              zero ads, zero Shorts, zero autoplay walls, and gentle bedtime locks.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="#quickstart"
                className="inline-flex items-center gap-2.5 rounded-2xl bg-tangerine-600 hover:bg-tangerine-700 text-white font-extrabold text-base px-6 py-4 shadow-storybook-amber transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Sparkles className="w-5 h-5" />
                <span>Self-Host in 60s</span>
              </a>

              <a
                href="https://github.com/cheuqar/fablebox"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-cream-50 hover:bg-white border-2 border-cream-300 text-espresso-900 font-extrabold text-base px-5 py-4 shadow-storybook transition-transform hover:-translate-y-0.5"
              >
                <Github className="w-5 h-5" />
                <span>Apache 2.0 Repo</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-sm font-bold text-espresso-700">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-meadow-500" />
                Android 15+ &amp; Google TV
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-meadow-500" />
                17 MCP AI Tools
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-meadow-500" />
                100% Free &amp; Open Source
              </span>
            </div>
          </motion.div>

          {/* Right Interactive 3D Parallax FableBox TV + Playable Remote */}
          <motion.div
            id="remote-demo"
            style={{ y: tvStageY }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="lg:col-span-7 perspective-1200"
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="preserve-3d relative rounded-[36px] bg-gradient-to-br from-tangerine-500 via-tangerine-600 to-tangerine-700 p-3.5 sm:p-5 shadow-storybook-lg border-4 border-amber-300/60"
            >
              {/* Tactile TV Antennae SVG peeking above bezel */}
              <svg
                aria-hidden="true"
                viewBox="0 0 220 44"
                className="absolute -top-9 left-1/2 -translate-x-1/2 w-44 h-10 pointer-events-none"
                fill="none"
              >
                <path
                  d="M84 42 L56 12"
                  stroke="#EA580C"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M136 42 L164 12"
                  stroke="#EA580C"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <circle cx="54" cy="10" r="8" fill="#F59E0B" />
                <circle cx="166" cy="10" r="8" fill="#F59E0B" />
                <path d="M72 44 C72 28 148 28 148 44 Z" fill="#EA580C" />
              </svg>

              {/* Inner Bezel / Screen */}
              <div className="rounded-[26px] bg-cream-100 border-4 border-espresso-900 overflow-hidden shadow-inner">
                {/* TV Top Status Bar */}
                <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-cream-50 border-b-2 border-cream-300">
                  <div className="flex items-center gap-2">
                    <img
                      src="/images/fablebox-icon.png"
                      alt=""
                      className="w-6 h-6 rounded-lg"
                    />
                    <span className="font-display font-extrabold text-sm text-espresso-900">
                      FableBox Living Room
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-meadow-100 text-meadow-500 px-2.5 py-0.5 text-[11px] font-extrabold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Whitelist Only
                    </span>
                    <span className="rounded-full bg-amber-100 text-tangerine-700 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums">
                      34m left today
                    </span>
                  </div>
                </div>

                {/* Live Interactive Screen Content */}
                <div className="relative p-4 sm:p-5 min-h-[340px] sm:min-h-[370px] flex flex-col justify-between gap-4">
                  <AnimatePresence mode="wait">
                    {playing ? (
                      <motion.div
                        key="player"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.25 }}
                        className={`relative flex-1 rounded-2xl bg-gradient-to-br ${selected.bgGradient} text-white p-5 flex flex-col justify-between overflow-hidden shadow-lg`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-black/35 backdrop-blur-sm text-xs font-extrabold flex items-center gap-1.5">
                            <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                            Media3 ExoPlayer · 1080p Ad-Free
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPlaying(false);
                              setProgress(0);
                            }}
                            className="px-3 py-1 rounded-full bg-black/45 hover:bg-black/65 text-xs font-bold flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            Back to Shelf
                          </button>
                        </div>

                        <div className="my-auto py-6 text-center space-y-2">
                          <motion.div
                            animate={{ scale: [1, 1.08, 1] }}
                            transition={{ repeat: Infinity, duration: 2.2 }}
                            className="w-16 h-16 mx-auto rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30"
                          >
                            <Play className="w-8 h-8 fill-white text-white ml-1" />
                          </motion.div>
                          <h3 className="font-display font-extrabold text-xl sm:text-2xl">
                            {selected.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-white/90 font-semibold">
                            When this episode ends, FableBox returns straight to your approved shelf — never autoplay.
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[11px] font-bold text-white/85 tabular-nums">
                            <span>Playing safe stream...</span>
                            <span>{progress}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-black/30 overflow-hidden">
                            <motion.div
                              className="h-full bg-amber-300 rounded-full"
                              animate={{ width: `${progress}%` }}
                              transition={{ ease: "linear", duration: 0.16 }}
                            />
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="shelf"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-4"
                      >
                        {/* Focused Hero Card inside TV */}
                        <motion.div
                          key={selected.id}
                          initial={{ opacity: 0, y: 10, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ type: "spring", stiffness: 280, damping: 24 }}
                          className="rounded-2xl bg-white border-2 border-cream-300 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                        >
                          <div
                            className={`sm:col-span-5 aspect-video rounded-xl bg-gradient-to-br ${selected.bgGradient} p-3 flex flex-col justify-between text-white relative overflow-hidden`}
                          >
                            <span className="self-start px-2.5 py-0.5 rounded-full bg-black/35 text-[10px] font-extrabold">
                              {selected.badge}
                            </span>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 text-xs font-extrabold">
                                <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                                Curated
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-black/50 text-[11px] font-bold tabular-nums">
                                {selected.duration}
                              </span>
                            </div>
                          </div>

                          <div className="sm:col-span-7 space-y-2">
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-tangerine-700 text-[11px] font-extrabold">
                              {selected.category}
                            </span>
                            <h3 className="font-display font-extrabold text-lg sm:text-xl text-espresso-900 leading-tight">
                              {selected.title}
                            </h3>
                            <p className="text-xs font-semibold text-espresso-500">
                              {selected.note}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setPlaying(true);
                                setProgress(0);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-xs font-extrabold px-4 py-2 transition-transform active:scale-95"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Press OK to Watch</span>
                            </button>
                          </div>
                        </motion.div>

                        {/* 4 Selectable Shelf Tiles */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {DEMO_EPISODES.map((ep, idx) => {
                            const active = idx === selectedIdx;
                            return (
                              <motion.button
                                key={ep.id}
                                type="button"
                                onClick={() => setSelectedIdx(idx)}
                                whileHover={{ y: -3 }}
                                whileTap={{ scale: 0.97 }}
                                className={`rounded-2xl p-2.5 text-left transition-all border-2 ${
                                  active
                                    ? "bg-white border-tangerine-600 ring-4 ring-amber-300/75 shadow-md"
                                    : "bg-cream-50 border-cream-300 opacity-80 hover:opacity-100"
                                }`}
                              >
                                <div
                                  className={`aspect-video rounded-lg bg-gradient-to-br ${ep.bgGradient} mb-2 flex items-end justify-end p-1.5`}
                                >
                                  <span className="px-1.5 py-0.5 rounded bg-black/55 text-[10px] font-bold text-white tabular-nums">
                                    {ep.duration}
                                  </span>
                                </div>
                                <div className="text-[11px] font-extrabold text-espresso-900 line-clamp-1">
                                  {ep.title}
                                </div>
                                <div className="text-[10px] font-semibold text-espresso-500 truncate">
                                  {ep.category}
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Floating 3D Interactive D-Pad Remote Pill */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-2 text-amber-50">
                <div className="text-xs font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                  <span>Try the live TV D-Pad (or press ← → Enter)</span>
                </div>

                <div className="flex items-center gap-1.5 bg-espresso-950/85 border border-amber-300/30 rounded-2xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    aria-label="Previous episode"
                    onClick={() => moveSelection(-1)}
                    className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-90 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Play selected episode"
                    onClick={() => {
                      setPlaying((p) => !p);
                      setProgress(0);
                    }}
                    className="px-3.5 h-8 rounded-xl bg-amber-400 hover:bg-amber-300 text-espresso-950 text-xs font-extrabold active:scale-95 transition"
                  >
                    {playing ? "STOP" : "OK"}
                  </button>
                  <button
                    type="button"
                    aria-label="Next episode"
                    onClick={() => moveSelection(1)}
                    className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center active:scale-90 transition"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
