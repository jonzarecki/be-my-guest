import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#fdf8f3",
        "cream-deep": "#eadcc8",
        paper: "#fffaf3",
        terracotta: "#c45c3e",
        "terracotta-deep": "#9a3f28",
        ink: "#2b2118",
        olive: "#8a9a6a",
        "olive-deep": "#4a5634",
      },
      boxShadow: {
        card: "0 10px 30px -18px rgba(43, 33, 24, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
