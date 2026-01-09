/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'hubs-green': '#00C853',
        'hubs-red': '#FF5252',
        'hubs-orange': '#FFB74D',
        'hubs-teal': '#00BCD4',
        'hubs-dark': '#1a1a2e',
        'hubs-panel': '#ffffff',
        'hubs-border': '#e0e0e0',
      },
    },
  },
  plugins: [],
}
