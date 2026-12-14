import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, CheckCircle2, ShieldAlert, Sparkles, Terminal } from "lucide-react";

interface McpScenario {
  id: string;
  label: string;
  prompt: string;
  steps: Array<{
    tool: string;
    detail: string;
    status: "ok" | "blocked";
  }>;
  summary: string;
}

const SCENARIOS: McpScenario[] = [
  {
    id: "dino",
    label: "Curate Dinosaur STEM",
    prompt: "Find calm 4–6yo dinosaur science videos from BBC or SciShow Kids and add them to STEM Science.",
    steps: [
      {
        tool: "resource: curation://policy",
        detail: "Loaded family 4–6yo guidelines (official broadcasters preferred, ban toy ads & AI slop)",
        status: "ok",
      },
      {
        tool: "search_youtube('BBC dinosaur science kids')",
        detail: "Returned 6 candidates · auto-filtered 2 Shorts & 1 previously blocked channel",
        status: "ok",
      },
      {
        tool: "add_curated_videos([UJPHtE3V38Y, joq-IUFNkrw])",
        detail: "Added 2 official episodes with parent curation notes to STEM Science",
        status: "ok",
      },
    ],
    summary: "2 official episodes added to STEM Science; 0 toy commercials leaked.",
  },
  {
    id: "audit",
    label: "Audit Queue & Ban Spam",
    prompt: "Review pending videos against our policy. Ban any toy unboxing or weird AI slop channels permanently.",
    steps: [
      {
        tool: "list_videos(status='pending')",
        detail: "Inspecting 3 newly fetched candidates from scheduled rules",
        status: "ok",
      },
      {
        tool: "ban_channel('UC_fake_toy_channel')",
        detail: "Blocked 'Toy Play Pretend Channel' permanently & removed all existing videos",
        status: "blocked",
      },
      {
        tool: "update_videos([Bo6lJrdeAfM -> approved])",
        detail: "Approved 'Numberblocks: Number Mystery' (BBC CBeebies) to TV shelf",
        status: "ok",
      },
    ],
    summary: "1 spam channel permanently blacklisted; 1 BBC episode approved.",
  },
  {
    id: "bedtime",
    label: "Insights & Bedtime",
    prompt: "What did our kid watch this week? Also set bedtime lock to 20:30 and daily limit to 40 minutes.",
    steps: [
      {
        tool: "get_watch_stats(days=7)",
        detail: "184 mins across 26 episodes · Top show: Bluey Family (42%), BBC Math (35%)",
        status: "ok",
      },
      {
        tool: "update_family_settings(daily_limit=40, bedtime='20:30')",
        detail: "Updated SQLite family_settings singleton · Starlight Night armed for 20:30",
        status: "ok",
      },
    ],
    summary: "Weekly watch report generated & bedtime guardrails saved.",
  },
];

export function AiMcpStudioSection() {
  const [activeId, setActiveId] = useState(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === activeId) || SCENARIOS[0];

  return (
    <section id="ai-mcp" className="relative py-24 sm:py-28 bg-cream-100 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Interactive MCP Console */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight text-espresso-900">
              Let your AI assistant curate,{" "}
              <span className="text-tangerine-600">under your family rules.</span>
            </h2>
            <p className="text-lg font-semibold text-espresso-700 leading-relaxed">
              FableBox ships with a native <strong>MCP Server v2</strong> (17 tools +{" "}
              <code className="font-mono text-sm bg-cream-200 px-1.5 py-0.5 rounded">curation://policy</code>{" "}
              resource) for Claude Desktop, Gemini CLI, and Cursor. Every tool shares
              the exact same blacklist engine as the backend.
            </p>

            {/* Scenario Switcher Pills */}
            <div className="flex flex-wrap gap-2">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveId(sc.id)}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-extrabold transition-all border-2 ${
                    sc.id === activeId
                      ? "bg-espresso-900 text-amber-300 border-espresso-900 shadow-sm"
                      : "bg-cream-50 text-espresso-700 border-cream-300 hover:bg-cream-200"
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            {/* Live Animated Tool Execution Console */}
            <div className="rounded-[28px] bg-espresso-950 text-cream-100 border-2 border-espresso-700 shadow-storybook-lg overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 bg-espresso-900 border-b border-white/10">
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-300">
                  <Terminal className="w-4 h-4" />
                  <span>fablebox-mcp · stdio / streamable-http</span>
                </div>
                <span className="text-[11px] font-bold text-cream-200/70">17 MCP Tools</span>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={scenario.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    {/* Parent Prompt Bubble */}
                    <div className="rounded-2xl bg-white/10 border border-white/10 px-4 py-3 text-sm font-semibold text-cream-50 flex items-start gap-2.5">
                      <Bot className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
                      <span>&ldquo;{scenario.prompt}&rdquo;</span>
                    </div>

                    {/* Staggered MCP Tool Calls */}
                    <div className="space-y-2.5">
                      {scenario.steps.map((st, idx) => (
                        <motion.div
                          key={st.tool}
                          initial={{ opacity: 0, x: -16 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.14, duration: 0.3 }}
                          className="rounded-xl bg-black/35 border border-white/10 p-3.5 flex items-start gap-3"
                        >
                          {st.status === "blocked" ? (
                            <ShieldAlert className="w-4 h-4 text-rose-400 flex-shrink-0 mt-1" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-1" />
                          )}
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-mono text-xs font-semibold text-amber-300 break-all">
                              {st.tool}
                            </div>
                            <div className="text-xs text-cream-200/85 font-medium">
                              {st.detail}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-white/10 text-xs font-extrabold text-emerald-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      <span>{scenario.summary}</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Right: 3D Tilting Generated AI Curator Workshop Diorama */}
          <div className="lg:col-span-5">
            <motion.div
              whileHover={{ rotateY: -6, rotateX: 4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 220, damping: 20 }}
              className="rounded-[32px] overflow-hidden border-2 border-cream-300 shadow-storybook-lg bg-white p-3"
            >
              <img
                src="/images/ai-curator-workshop.jpg"
                alt="AI curation workshop sorting wholesome storybook tokens"
                className="w-full rounded-[22px] object-cover aspect-[4/3]"
                loading="lazy"
              />
              <div className="px-3 pt-4 pb-2 flex items-center justify-between gap-3">
                <div>
                  <div className="font-display font-extrabold text-base text-espresso-900">
                    Policy-First AI Curation
                  </div>
                  <div className="text-xs font-semibold text-espresso-500">
                    Automatic Shorts &amp; blacklist filtering built into SQLite
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-tangerine-700 text-xs font-extrabold flex-shrink-0">
                  MCP v2
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
