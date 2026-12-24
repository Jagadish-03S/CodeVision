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
          bg: "#070A12",
          "bg-secondary": "#0C1220",
          panel: "#111A2B",
          surface: "#141F32",
          "surface-hover": "#19263D",
          border: "#1E2C45",
          "border-bright": "#2B3F63",
          primary: "#648BFF",
          secondary: "#9875FF",
          cyan: "#38D9E8",
          text: "#F5F7FF",
          muted: "#91A0B8",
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
        glow: "0 0 40px rgba(100, 139, 255, 0.14)",
        "glow-sm": "0 0 18px rgba(100, 139, 255, 0.2)",
        "glow-cyan": "0 0 36px rgba(56, 217, 232, 0.16)",
        card: "0 10px 30px -12px rgba(0, 0, 0, 0.55)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseSlow: {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.9" },
        },
        spinSlow: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        shimmer: "shimmer 2.2s linear infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-slow": "pulseSlow 4s ease-in-out infinite",
        "spin-slow": "spinSlow 26s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
