/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef2f9",
          100: "#dbe2f0",
          200: "#c8d3e9",
          300: "#b6c5e2",
          400: "#a4b6db",
          500: "#92a8d3",
          600: "#8099cc",
          700: "#6d8ac5",
          800: "#1242a0",
          900: "#003399",
          950: "#001133",
        },
        dark: {
          900: "#0f172a",
          800: "#1e293b",
          700: "#334155",
        },
      },
      boxShadow: {
        classic: "0 4px 20px -2px rgba(0, 51, 153, 0.12), 0 2px 6px -1px rgba(15, 23, 42, 0.06)",
        "classic-lg": "0 10px 30px -4px rgba(0, 51, 153, 0.18), 0 4px 10px -2px rgba(15, 23, 42, 0.08)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};