import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0f1115",
        surface: "#171a21",
        surface2: "#1f232c",
        border: "#2a2f3a",
        accent: "#5b8def",
        good: "#3fb66f",
        text: "#e7e9ee",
        subtext: "#9aa3b2",
      },
      borderRadius: {
        card: "16px",
      },
    },
  },
  plugins: [],
};
export default config;
