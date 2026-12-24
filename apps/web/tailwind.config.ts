import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cv: {
          bg: "#080B14",
          "bg-secondary": "#101827",
          surface: "#151F30",
          "surface-hover": "#1B273C",
          border: "#22304A",
          primary: "#6C8CFF",
          secondary: "#A78BFA",
          cyan: "#39D5E8",
          text: "#F4F7FF",
          muted: "#98A6BD",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Cascadia Code",
          "Consolas",
          "ui-monospace",
          "monospace",
        ],
      },
      boxShadow: {
        glow: "0 0 40px rgba(108, 140, 255, 0.16)",
        "glow-cyan": "0 0 36px rgba(57, 213, 232, 0.14)",
      },
      backgroundImage: {
        "cv-grid":
          "linear-gradient(to right, rgba(108,140,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(108,140,255,0.06) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;
