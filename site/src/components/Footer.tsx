import { Github, Heart } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-cream-200 border-t-2 border-cream-300 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <img
            src="/images/fablebox-icon.png"
            alt="FableBox"
            className="w-10 h-10 rounded-xl border border-cream-300 bg-white"
          />
          <div>
            <div className="font-display font-extrabold text-lg text-espresso-900">
              FableBox
            </div>
            <div className="text-xs font-semibold text-espresso-500 flex items-center gap-1">
              <span>Built for calmer living rooms</span>
              <Heart className="w-3 h-3 text-tangerine-600 fill-tangerine-600" />
              <span>Apache License 2.0</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm font-bold text-espresso-700">
          <a
            href="https://github.com/cheuqar/fablebox"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-tangerine-700"
          >
            <Github className="w-4 h-4" />
            <span>Repository</span>
          </a>
          <a
            href="https://github.com/cheuqar/fablebox/blob/main/docs/CURATION_POLICY.md"
            target="_blank"
            rel="noreferrer"
            className="hover:text-tangerine-700"
          >
            Curation Policy
          </a>
          <a
            href="https://github.com/cheuqar/fablebox/blob/main/CONTRIBUTING.md"
            target="_blank"
            rel="noreferrer"
            className="hover:text-tangerine-700"
          >
            Contributing
          </a>
          <a
            href="https://github.com/cheuqar/fablebox/blob/main/LICENSE"
            target="_blank"
            rel="noreferrer"
            className="hover:text-tangerine-700"
          >
            Apache 2.0
          </a>
        </div>
      </div>
    </footer>
  );
}
