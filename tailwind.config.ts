import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 900: "#0f2438", 700: "#1f3a52" },
        paper: { 100: "#edefec" },
        brass: { 500: "#a8763e", 600: "#8f6231" },
        oxblood: { 600: "#8c3b2e" },
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
