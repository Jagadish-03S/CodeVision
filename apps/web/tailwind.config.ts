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
          obsidian: "#050711",
          bg: "#050711",
          "bg-secondary": "#090D1A",
          indigo: "#111631",
          panel: "#0D1226",
          surface: "#111631",
          "surface-hover": "#171E3E",
          border: "#1C2544",
          "border-bright": "#2B3866",
          primary: "#5678FF",
          secondary: "#A18AFF",
          cyan: "#54E5F2",
          text: "#EDF2FF",
          muted: "#8B98B8",
        },
      },
      fontFamily: {
        sans: [
          "Space Grotesk",
          "Inter",
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: [
          "IBM Plex Mono",
          "JetBrains Mono",
          "Cascadia Code",
          "Consolas",
          "ui-monospace",
          "monospace",
        ],
      },
      boxShadow: {
        glow: "0 0 60px rgba(86, 120, 255, 0.16)",
        "glow-sm": "0 0 22px rgba(86, 120, 255, 0.24)",
        "glow-cyan": "0 0 48px rgba(84, 229, 242, 0.2)",
        card: "0 20px 50px -24px rgba(0, 0, 0, 0.85)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pulseSlow: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.8" },
        },
        spinSlow: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        shimmer: "shimmer 2.2s linear infinite",
        float: "float 7s ease-in-out infinite",
        "pulse-slow": "pulseSlow 5s ease-in-out infinite",
        "spin-slow": "spinSlow 32s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
