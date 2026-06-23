/** @type {import('tailwindcss').config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'bg-main': '#121212',
        'sidebar-dark': '#1E1E1E',
        'cards-gray': '#2A2A2A',
        'primary-accent': '#FF6B00',
        'hover-orange': '#E65100',
        'text-main': '#FFFFFF',
        'text-secondary': '#B0B0B0',
        'success-green': '#4CAF50',
        'warning-amber': '#FFA000',
        'error-red': '#F44336',
      },
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
        jetbrains: ['JetBrains Mono', 'monospace'],
        poppins: ['Poppins', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 45px rgba(56, 189, 248, 0.18)',
        neon: '0 0 16px rgba(0, 217, 255, 0.32)',
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
