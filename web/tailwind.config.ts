import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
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
          900: "#2B2118",
          700: "#4E3E30",
          500: "#6E5D4F",
          400: "#8F7C6B",
        },
        tangerine: {
          400: "#FB923C",
          500: "#F59E0B",
          600: "#EA580C",
          700: "#C2410C",
        },
        starlight: {
          950: "#12172B",
          900: "#1B223C",
          800: "#263054",
          200: "#FDE68A",
        },
      },
      fontFamily: {
        rounded: [
          "'SF Pro Rounded'",
          "'Hiragino Maru Gothic ProN'",
          "'PingFang HK'",
          "'PingFang TC'",
          "ui-rounded",
          "'Segoe UI'",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        storybook: "0 10px 28px -8px rgba(92, 62, 24, 0.14), 0 3px 0 0 #E7D2B3",
        "storybook-focus":
          "0 18px 40px -10px rgba(234, 88, 12, 0.28), 0 5px 0 0 #F59E0B",
        "storybook-sm": "0 4px 12px -4px rgba(92, 62, 24, 0.10), 0 2px 0 0 #EEDBC0",
      },
    },
  },
  plugins: [],
};
export default config;
