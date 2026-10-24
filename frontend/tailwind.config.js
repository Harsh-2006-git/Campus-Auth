/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bgDark: '#0f172a',
        bgDarkEnd: '#1e1b4b',
        accentPrimary: '#818cf8',
        accentSecondary: '#c084fc',
        textPrimary: '#f8fafc',
        textSecondary: '#94a3b8',
      },
      animation: {
        'float': 'float 10s infinite ease-in-out alternate',
        'float-delay': 'float 10s infinite ease-in-out alternate -5s',
      },
      keyframes: {
        float: {
          '0%': { transform: 'translate(0, 0)' },
          '100%': { transform: 'translate(30px, 50px)' },
        }
      }
    },
  },
  plugins: [],
}
