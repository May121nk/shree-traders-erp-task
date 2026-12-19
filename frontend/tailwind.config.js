/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        sidebar: {
          DEFAULT: '#132033',
          hover: '#1D304A',
          active: '#0F6CBD',
        },
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          600: '#0F6CBD',
          700: '#0B5394',
          800: '#094072',
        },
      },
    },
  },
  plugins: [],
};
