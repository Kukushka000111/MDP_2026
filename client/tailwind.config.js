/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: "#FAF9F6",
        surface: "#FFFFFF",
        "surface-muted": "#F3F1EC",
        line: "#E8E6E1",
        "line-strong": "#D6D3CC",
        ink: "#18181B",
        "ink-hover": "#27272A",
        "ink-muted": "#6B6862",
        terracotta: {
          DEFAULT: "#C2410C",
          hover: "#9A3412",
          soft: "#FFF7ED",
          border: "#FDBA74"
        }
      },
      fontFamily: {
        display: ['"Manrope"', "system-ui", "-apple-system", "sans-serif"],
        sans: ['"Golos Text"', "system-ui", "-apple-system", "sans-serif"]
      }
    }
  },
  plugins: []
};
