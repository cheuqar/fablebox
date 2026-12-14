import { useState } from "react";
import { Check, Copy, Github, Rocket } from "lucide-react";

const SNIPPETS: Record<string, { label: string; code: string }> = {
  quickstart: {
    label: "1. Mac / Linux Quick Start",
    code: `git clone https://github.com/cheuqar/fablebox.git
cd fablebox

# Backend setup & 14-episode demo seed
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && cp .env.example .env
python scripts/seed_ai_curation_demo.py

# Web setup & one-command family launch
cd ../web && cp .env.example .env.local && npm install
cd .. && ./scripts/dev.sh`,
  },
  mcp: {
    label: "2. AI MCP v2 Config",
    code: `{
  "mcpServers": {
    "fablebox": {
      "command": "/path/to/fablebox/backend/.venv/bin/python",
      "args": ["-m", "app.mcp_server"],
      "cwd": "/path/to/fablebox/backend"
    }
  }
}`,
  },
  android: {
    label: "3. Android 15+ APK Build",
    code: `cd android-tv-shell
./gradlew assembleDebug

# Sideload to Google TV or Android 15+ phone/tablet
adb install -r app/build/outputs/apk/debug/app-debug.apk`,
  },
};

export function ArchitectureQuickStartSection() {
  const [tab, setTab] = useState<string>("quickstart");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(SNIPPETS[tab].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="quickstart" className="relative py-24 sm:py-28 bg-cream-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-14">
        {/* Animated SVG Signal Architecture */}
        <div className="space-y-6">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-espresso-900">
              Clean self-hosted architecture.{" "}
              <span className="text-tangerine-600">No cloud lock-in.</span>
            </h2>
            <p className="text-lg font-semibold text-espresso-700">
              Everything stays inside your home Wi-Fi in a single SQLite WAL file.
            </p>
          </div>

          <div className="rounded-[28px] bg-white border-2 border-cream-300 shadow-storybook p-4 sm:p-6 overflow-x-auto">
            <svg
              viewBox="0 0 980 230"
              className="w-full min-w-[720px] h-auto"
              role="img"
              aria-label="FableBox architecture flow diagram"
            >
              {/* Connection base paths */}
              <path d="M210 75 L340 115" stroke="#EEDBC0" strokeWidth="4" fill="none" />
              <path d="M210 165 L340 125" stroke="#EEDBC0" strokeWidth="4" fill="none" />
              <path d="M510 120 L615 120" stroke="#EEDBC0" strokeWidth="4" fill="none" />
              <path d="M785 120 L845 120" stroke="#EEDBC0" strokeWidth="4" fill="none" />

              {/* Animated golden signal pulses */}
              <path
                d="M210 75 L340 115"
                stroke="#EA580C"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                className="animate-signal-flow"
              />
              <path
                d="M210 165 L340 125"
                stroke="#F59E0B"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                className="animate-signal-flow"
              />
              <path
                d="M510 120 L615 120"
                stroke="#EA580C"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                className="animate-signal-flow"
              />
              <path
                d="M785 120 L845 120"
                stroke="#2E9E6B"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                className="animate-signal-flow"
              />

              {/* Node 1: Android 15 / Google TV */}
              <rect x="20" y="34" width="190" height="76" rx="18" fill="#FFF8EC" stroke="#EA580C" strokeWidth="2.5" />
              <text x="115" y="66" textAnchor="middle" fill="#2B2118" fontSize="14" fontWeight="800">
                Android 15+ &amp; Google TV
              </text>
              <text x="115" y="88" textAnchor="middle" fill="#6E5D4F" fontSize="11.5" fontWeight="700">
                WebView + Media3 1080p
              </text>

              {/* Node 2: Parent Phone / AI MCP */}
              <rect x="20" y="130" width="190" height="76" rx="18" fill="#FFF8EC" stroke="#F59E0B" strokeWidth="2.5" />
              <text x="115" y="162" textAnchor="middle" fill="#2B2118" fontSize="14" fontWeight="800">
                Parent Phone &amp; AI MCP
              </text>
              <text x="115" y="184" textAnchor="middle" fill="#6E5D4F" fontSize="11.5" fontWeight="700">
                /admin + 17 MCP Tools
              </text>

              {/* Node 3: Next.js LAN Proxy */}
              <rect x="340" y="76" width="170" height="88" rx="20" fill="#FAEFDB" stroke="#2B2118" strokeWidth="2.5" />
              <text x="425" y="112" textAnchor="middle" fill="#2B2118" fontSize="14" fontWeight="800">
                Next.js LAN Proxy
              </text>
              <text x="425" y="134" textAnchor="middle" fill="#6E5D4F" fontSize="11.5" fontWeight="700">
                :3000 → /api/* rewrite
              </text>

              {/* Node 4: FastAPI Core */}
              <rect x="615" y="68" width="170" height="104" rx="20" fill="#2B2118" />
              <text x="700" y="106" textAnchor="middle" fill="#FDE68A" fontSize="14" fontWeight="800">
                FastAPI + yt-dlp
              </text>
              <text x="700" y="128" textAnchor="middle" fill="#FFF8EC" fontSize="11" fontWeight="600">
                403 Whitelist Guard
              </text>
              <text x="700" y="148" textAnchor="middle" fill="#FFF8EC" fontSize="11" fontWeight="600">
                423 Screen-Time Lock
              </text>

              {/* Node 5: SQLite WAL */}
              <rect x="845" y="76" width="115" height="88" rx="20" fill="#E3F7ED" stroke="#2E9E6B" strokeWidth="2.5" />
              <text x="902" y="114" textAnchor="middle" fill="#1D150F" fontSize="14" fontWeight="800">
                SQLite WAL
              </text>
              <text x="902" y="136" textAnchor="middle" fill="#2E9E6B" fontSize="11" fontWeight="800">
                Local DB
              </text>
            </svg>
          </div>
        </div>

        {/* Copyable Quick Start */}
        <div className="rounded-[32px] bg-espresso-950 text-cream-50 p-6 sm:p-10 shadow-storybook-lg space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-amber-300 flex items-center gap-2.5">
                <Rocket className="w-6 h-6" />
                <span>Run FableBox tonight in 60 seconds</span>
              </h3>
              <p className="text-sm font-semibold text-cream-200/80">
                Apache 2.0 licensed · Tested on macOS, Linux, Google TV &amp; Android 15 (API 35)
              </p>
            </div>

            <a
              href="https://github.com/cheuqar/fablebox"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-espresso-950 font-extrabold text-sm px-5 py-3 transition-transform active:scale-95"
            >
              <Github className="w-4 h-4" />
              <span>Star on GitHub</span>
            </a>
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(SNIPPETS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setCopied(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition ${
                  tab === key
                    ? "bg-tangerine-600 text-white"
                    : "bg-white/10 text-cream-200 hover:bg-white/15"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative rounded-2xl bg-black/50 border border-white/10 p-5">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold text-cream-50 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
            <pre className="font-mono text-xs sm:text-sm text-amber-100 overflow-x-auto pr-20 leading-relaxed">
              {SNIPPETS[tab].code}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
