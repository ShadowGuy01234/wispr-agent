import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"]
      },
      colors: {
        studio: {
          bg: "#0D1117",
          panel: "#141A22",
          inset: "#0B0F15",
          border: "#25303F"
        },
        irctc: {
          coral: "#E84E3B",
          orange: "#F47A20",
          tangerine: "#FA982B",
          crimson: "#D93B3B",
          cta: "#F04E4E",
          canvas: "#EAEAEA",
          selected: "#FFF1EB",
          link: "#0E77C4"
        },
        saarthi: {
          surface: "#0B1220",
          card: "#152033",
          amber: "#F5B82E",
          amberDark: "#D97706"
        }
      }
    }
  },
  plugins: []
} satisfies Config;
