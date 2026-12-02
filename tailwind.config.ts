import type { Config } from 'tailwindcss'
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#050b1a', 900: '#0a1530', 800: '#0f1f45', 700: '#173063' },
        brand: { DEFAULT: '#22d3ee', dark: '#0891b2' },
        accent: '#8b5cf6'
      },
      fontFamily: { sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
} satisfies Config
