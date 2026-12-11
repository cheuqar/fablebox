import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FableBox — Storybook Kids TV",
  description: "A sunlit storybook television for kids — whitelist-only YouTube curated by parents & AI (MCP).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK">
      <body className="min-h-screen antialiased bg-cream-100 text-espresso-900">
        {children}
      </body>
    </html>
  );
}
