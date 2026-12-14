import { motion, useScroll, useSpring } from "framer-motion";
import { Github, Moon, Sparkles, Tv } from "lucide-react";

export function Navbar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <header className="fixed top-0 inset-x-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-3">
        <nav
          aria-label="Primary"
          className="relative flex items-center justify-between gap-4 rounded-2xl bg-cream-50/90 backdrop-blur-md border-2 border-cream-300/90 px-4 sm:px-5 py-2.5 shadow-storybook"
        >
          <a href="#top" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-cream-300 bg-white shadow-sm group-hover:scale-105 transition-transform">
              <img
                src="/images/fablebox-icon.png"
                alt="FableBox"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-display font-extrabold text-xl tracking-tight text-espresso-900">
              FableBox
            </span>
          </a>

          <div className="hidden lg:flex items-center gap-1 text-sm font-bold text-espresso-700">
            {[
              { href: "#remote-demo", label: "Interactive TV" },
              { href: "#shield", label: "Algorithm Shield" },
              { href: "#bedtime", label: "Starlight Lock" },
              { href: "#ai-mcp", label: "AI MCP v2" },
              { href: "#devices", label: "Android 15+" },
              { href: "#quickstart", label: "Self-Host" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-xl hover:bg-cream-200 hover:text-espresso-900 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#bedtime"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-starlight-900 text-starlight-200 text-xs font-extrabold hover:bg-starlight-800 transition-colors"
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Bedtime Demo</span>
            </a>
            <a
              href="https://github.com/cheuqar/fablebox"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-tangerine-600 hover:bg-tangerine-700 text-white text-sm font-extrabold shadow-sm transition-transform active:scale-95"
            >
              <Github className="w-4 h-4" />
              <span>GitHub</span>
            </a>
          </div>

          {/* Scroll progress ribbon integrated cleanly along bottom border */}
          <motion.div
            style={{ scaleX }}
            className="origin-left absolute left-3 right-3 -bottom-[2px] h-[3px] rounded-full bg-gradient-to-r from-tangerine-500 via-tangerine-600 to-starlight-700"
          />
        </nav>
      </div>
    </header>
  );
}
