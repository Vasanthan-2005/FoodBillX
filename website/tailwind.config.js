/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0B0A09',
          surface: '#141210',
          elevated: '#1B1815',
          border: 'rgba(245, 180, 97, 0.14)',
        },
        saffron: {
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
        },
        turmeric: {
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
        },
        cream: {
          100: '#FAF3E0',
          200: '#F2E5C6',
          300: '#D9C7A3',
        },
        spice: {
          brown: '#3E2723',
          warm: '#5D4037',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        saffron: '0 12px 32px -12px rgba(249, 115, 22, 0.35)',
        card: '0 18px 40px -24px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};
