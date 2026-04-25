/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          base: '#030303',
          blue: '#3B82F6',
          surface: '#18181b',
        }
      }
    },
  },
  plugins: [],
}
