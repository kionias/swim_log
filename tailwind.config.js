/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ocean: {
          50: '#f0f7fd',
          100: '#dceefb',
          200: '#bbdff8',
          300: '#86c8f3',
          400: '#48abea',
          500: '#1c8fdb',
          600: '#0b73c0',
          700: '#095c9d',
          800: '#0c4d80',
          900: '#0f406a',
          950: '#0a2947',
        }
      }
    },
  },
  plugins: [],
}

