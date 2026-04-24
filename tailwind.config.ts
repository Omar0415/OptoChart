import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Warm blue primary — softer than default tailwind blue.
        brand: {
          50: "#eef3fb",
          100: "#d8e3f5",
          200: "#b4c8ec",
          300: "#89a8df",
          400: "#6689d1",
          500: "#4a7bd7",
          600: "#3b63b5",
          700: "#304f92",
          800: "#263f75",
          900: "#1f325d",
        },
        // Warm neutral background for a non-clinical feel.
        cream: "#faf7f2",
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
