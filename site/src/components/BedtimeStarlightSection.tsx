import { useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { Clock, Lock, Moon, Sparkles, Unlock } from "lucide-react";

export function BedtimeStarlightSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const starsY = useTransform(scrollYProgress, [0, 1], [60, -80]);
  const dioramaScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.95, 1.03, 0.98]);

  const [dailyLimit, setDailyLimit] = useState(45);
  const [watchedMins, setWatchedMins] = useState(32);
  const [bedtimeLocked, setBedtimeLocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinFeedback, setPinFeedback] = useState<string | null>(null);

  const isLocked = bedtimeLocked || watchedMins >= dailyLimit;

  const handleDigit = (d: string) => {
    setPinFeedback(null);
    if (pinInput.length < 4) setPinInput((p) => p + d);
  };

  const handleUnlock = () => {
    if (pinInput === "1234") {
      setBedtimeLocked(false);
      setDailyLimit((lim) => Math.max(lim, watchedMins + 15));
      setPinInput("");
      setPinFeedback("Unlocked! +15 minutes granted for today.");
    } else {
      setPinInput("");
      setPinFeedback("Hint: try demo PIN 1234");
    }
  };

  return (
    <section
      id="bedtime"
      ref={sectionRef}
      className="relative py-24 sm:py-32 bg-gradient-to-b from-starlight-950 via-starlight-900 to-starlight-950 text-cream-50 overflow-hidden"
    >
      {/* Parallax SVG Constellation Sky */}
      <motion.svg
        style={{ y: starsY }}
        aria-hidden="true"
        viewBox="0 0 1440 700"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
        fill="none"
      >
        {[
          [140, 110, 4],
          [310, 210, 2.5],
          [540, 90, 3.5],
          [780, 170, 3],
          [1020, 95, 4.5],
          [1280, 190, 3],
          [220, 460, 2.5],
          [1180, 480, 3.5],
        ].map(([cx, cy, r], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={r}
            fill="#FDE68A"
            className="animate-twinkle"
            style={{
              transformOrigin: `${cx}px ${cy}px`,
              animationDelay: `${idx * 0.4}s`,
            }}
          />
        ))}
        <path
          d="M140 110 L310 210 L540 90 L780 170"
          stroke="#FDE68A"
          strokeOpacity="0.18"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        <path
          d="M1020 95 L1280 190 L1180 480"
          stroke="#FDE68A"
          strokeOpacity="0.18"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
      </motion.svg>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Generated Bedtime Diorama + Interactive Controls */}
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-starlight-200 leading-tight">
              When time is up, the TV goes to sleep with them.
            </h2>
            <p className="text-lg text-cream-200/90 font-semibold leading-relaxed">
              Instead of abrupt meltdowns, FableBox transitions gently into{" "}
              <strong className="text-starlight-200">Starlight Night</strong> when
              daily minutes or bedtime (e.g. 20:30–07:00) arrive. The backend enforces
              HTTP <code className="font-mono text-sm bg-starlight-800 px-1.5 py-0.5 rounded text-starlight-200">423 Locked</code>{" "}
              so streams stay truly paused until a parent enters their PIN.
            </p>

            {/* Generated Bedtime Artwork Card */}
            <motion.div
              style={{ scale: dioramaScale }}
              className="rounded-[28px] overflow-hidden border-2 border-starlight-200/25 shadow-starlight"
            >
              <img
                src="/images/bedtime-starlight.jpg"
                alt="FableBox Starlight Bedtime diorama"
                className="w-full aspect-video object-cover"
                loading="lazy"
              />
            </motion.div>
          </div>

          {/* Right: Interactive Live Screen-Time Guard & PIN Keypad */}
          <div className="lg:col-span-6">
            <div className="rounded-[32px] bg-starlight-800/85 backdrop-blur-md border-2 border-starlight-200/25 p-6 sm:p-8 shadow-starlight space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-starlight-200/15 flex items-center justify-center text-starlight-200">
                    {isLocked ? <Lock className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-xl text-white">
                      Interactive Screen-Time Guard
                    </h3>
                    <p className="text-xs font-semibold text-cream-200/75">
                      Drag the sliders or trigger Bedtime — unlock with PIN{" "}
                      <span className="font-mono text-starlight-200">1234</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBedtimeLocked((b) => !b);
                    setPinFeedback(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                    bedtimeLocked
                      ? "bg-amber-400 text-espresso-950"
                      : "bg-starlight-700 hover:bg-starlight-900 text-starlight-200 border border-starlight-200/30"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{bedtimeLocked ? "Bedtime Active (20:30)" : "Simulate 20:30 Bedtime"}</span>
                </button>
              </div>

              {/* Interactive Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="rounded-2xl bg-starlight-900/90 border border-white/10 p-4 space-y-2 block">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span className="text-cream-200/80">Daily Limit</span>
                    <span className="text-starlight-200 tabular-nums">{dailyLimit} min</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={90}
                    step={5}
                    value={dailyLimit}
                    onChange={(e) => setDailyLimit(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <label className="rounded-2xl bg-starlight-900/90 border border-white/10 p-4 space-y-2 block">
                  <div className="flex justify-between text-xs font-extrabold">
                    <span className="text-cream-200/80">Watched Today</span>
                    <span className="text-starlight-200 tabular-nums">{watchedMins} min</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={1}
                    value={watchedMins}
                    onChange={(e) => setWatchedMins(Number(e.target.value))}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </label>
              </div>

              {/* Live TV Status Preview */}
              <AnimatePresence mode="wait">
                {isLocked ? (
                  <motion.div
                    key="locked"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="rounded-2xl bg-starlight-950 border-2 border-starlight-200/35 p-6 text-center space-y-4"
                  >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-starlight-200/15 text-starlight-200 text-xs font-extrabold">
                      <Moon className="w-3.5 h-3.5" />
                      <span>
                        {bedtimeLocked
                          ? "Bedtime Schedule · HTTP 423 Locked"
                          : "Daily Limit Reached · HTTP 423 Locked"}
                      </span>
                    </div>
                    <h4 className="font-display font-extrabold text-2xl text-starlight-200">
                      Time to rest our eyes — see you tomorrow!
                    </h4>

                    {/* Working PIN Keypad */}
                    <div className="max-w-xs mx-auto space-y-3 pt-2">
                      <div className="rounded-xl bg-starlight-900 border border-starlight-200/30 py-2 font-mono text-lg tracking-[0.4em] text-white min-h-[44px]">
                        {pinInput ? "•".repeat(pinInput.length) : "PIN: 1234"}
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "CLR", "OK"].map(
                          (key) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                if (key === "CLR") setPinInput("");
                                else if (key === "OK") handleUnlock();
                                else handleDigit(key);
                              }}
                              className={`py-2 rounded-xl text-xs font-extrabold transition active:scale-95 ${
                                key === "OK"
                                  ? "bg-amber-400 hover:bg-amber-300 text-espresso-950"
                                  : "bg-starlight-800 hover:bg-starlight-700 text-white"
                              }`}
                            >
                              {key}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="open"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="rounded-2xl bg-emerald-950/60 border-2 border-emerald-400/35 p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-emerald-300 text-xs font-extrabold">
                        <Unlock className="w-4 h-4" />
                        Playback Open
                      </span>
                      <span className="text-sm font-extrabold text-starlight-200 tabular-nums">
                        {Math.max(0, dailyLimit - watchedMins)} minutes remaining
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-starlight-950 overflow-hidden">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-400"
                        animate={{
                          width: `${Math.min(100, Math.round((watchedMins / dailyLimit) * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="text-xs font-semibold text-cream-200/80">
                      Drag &ldquo;Watched Today&rdquo; to {dailyLimit} min or click &ldquo;Simulate 20:30 Bedtime&rdquo; to trigger Starlight Lock.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {pinFeedback && (
                <div className="rounded-xl bg-amber-400/15 border border-amber-300/30 px-4 py-2 text-xs font-extrabold text-starlight-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>{pinFeedback}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
