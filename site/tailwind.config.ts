import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#FFFDF8",
          100: "#FFF8EC",
          200: "#FAEFDB",
          300: "#EEDBC0",
        },
        espresso: {
          950: "#1D150F",
          900: "#2B2118",
          700: "#4E3E30",
          500: "#6E5D4F",
        },
        tangerine: {
          400: "#FB923C",
          500: "#F59E0B",
          600: "#EA580C",
          700: "#C2410C",
        },
        starlight: {
          950: "#0D1123",
          900: "#12172B",
          800: "#1B223C",
          700: "#273157",
          200: "#FDE68A",
        },
        meadow: {
          500: "#2E9E6B",
          100: "#E3F7ED",
        },
      },
      fontFamily: {
        display: ["'Bricolage Grotesque'", "ui-rounded", "system-ui", "sans-serif"],
        sans: ["'Nunito'", "ui-rounded", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        storybook: "0 18px 40px -12px rgba(92, 56, 18, 0.18), 0 4px 0 0 #E5CFAF",
        "storybook-lg": "0 28px 65px -16px rgba(92, 56, 18, 0.24), 0 6px 0 0 #DEC299",
        "storybook-amber": "0 20px 44px -10px rgba(234, 88, 12, 0.34), 0 5px 0 0 #C2410C",
        starlight: "0 24px 60px -16px rgba(4, 7, 19, 0.65), 0 0 0 1px rgba(253, 230, 138, 0.16)",
      },
    },
  },
  plugins: [],
} satisfies Config;
