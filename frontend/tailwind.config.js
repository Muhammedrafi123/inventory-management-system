/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        muted: "#667085",
        line: "#e6e8ef",
        surface: "#f7f8fb"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(23,32,51,0.08)"
      }
    }
  },
  plugins: []
};
