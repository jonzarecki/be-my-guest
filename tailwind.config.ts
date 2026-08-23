import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#f6efe4",
        terracotta: "#c45c3e",
        ink: "#2b2118",
      },
    },
  },
  plugins: [],
};

export default config;
