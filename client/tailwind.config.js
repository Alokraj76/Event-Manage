/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['DM Serif Display', 'Georgia', 'serif'],
      },
      colors: {
        /* Keep existing slate utility names, but give them a warm charcoal/green cast. */
        slate: {
          50: '#eef4ef',
          100: '#dce9df',
          200: '#c7d8cb',
          300: '#b1c7b7',
          400: '#9cafa2',
          500: '#829889',
          600: '#667d6d',
          700: '#405648',
          800: '#26352b',
          900: '#19231d',
          950: '#111714',
        },
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      boxShadow: {
        glow: '0 0 36px rgba(16, 185, 129, 0.13)',
        card: '0 8px 28px rgba(0, 0, 0, 0.2)',
      },
    },
  },
  plugins: [],
};
