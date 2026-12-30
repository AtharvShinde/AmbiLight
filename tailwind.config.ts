import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#050507",
        surface: "#0b0b10",
        card: "#111118",
        "card-hover": "#16161f",
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"Segoe UI"',
          "sans-serif",
        ],
      },
      borderRadius: {
        panel: "28px",
      },
      letterSpacing: {
        display: "-0.04em",
        tighter2: "-0.03em",
      },
    },
  },
  plugins: [],
};

export default config;
