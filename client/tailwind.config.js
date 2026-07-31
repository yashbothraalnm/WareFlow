/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fraunces", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        cream: {
          50: "#FFFDF9",
          100: "#FBF6EC",
          200: "#F5EBD8",
          300: "#EDDDC0",
          400: "#E2CB9E",
        },
        brand: {
          50: "#FBF0EC",
          100: "#F4DCD2",
          200: "#E6B7A2",
          300: "#D28F6E",
          400: "#BC6A47",
          500: "#A34E2E", // primary terracotta
          600: "#8A3E23",
          700: "#6E2F1A",
          800: "#552413",
          900: "#3D190D",
        },
        ink: {
          50: "#F7F5F2",
          400: "#8B8477",
          600: "#5C554A",
          800: "#332E26",
          900: "#211D17",
        },
      },
      boxShadow: {
        soft: "0 2px 10px -2px rgba(85, 36, 19, 0.08), 0 1px 3px -1px rgba(85, 36, 19, 0.06)",
        lifted: "0 12px 28px -8px rgba(85, 36, 19, 0.18)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(16px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.35s ease-out both",
        slideUp: "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) both",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};
