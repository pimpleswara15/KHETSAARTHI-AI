/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // KhetSaarthi 2.0 identity
        canopy: '#0B291E',
        forest: {
          DEFAULT: '#173F2A',
          deep: '#0B291E',
          light: '#1F5C43',
        },
        emerald: {
          DEFAULT: '#10B981',
          soft: '#D1FAE5',
        },
        leaf: {
          DEFAULT: '#286B45',
          hover: '#215A3A',
          soft: '#E7F6EF',
        },
        harvest: {
          DEFAULT: '#F59E0B',
          deep: '#B45309',
          soft: '#FEF3C7',
        },
        terracotta: {
          DEFAULT: '#EF4444',
          deep: '#B91C1C',
          soft: '#FEF2F2',
        },
        ivory: '#F6F8F5',
        ink: '#0F1F18',
        slate2: '#475569',
        mutedink: '#94A3B8',
        // legacy aliases kept so existing classes keep working
        sage: {
          DEFAULT: '#34D399',
          light: '#D1FAE5',
          pale: '#DCE6D8',
          muted: '#F1F7F3',
        },
        charcoal: '#0F1F18',
        champagne: '#F59E0B',
        amberRisk: '#F59E0B',
        muted: '#94A3B8',
        canvas: '#EDF2EE',
      },
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          'Noto Sans Devanagari',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        display: ['Fraunces', 'Noto Sans Devanagari', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,41,30,0.05), 0 8px 24px -12px rgba(11,41,30,0.18)',
        lift: '0 18px 40px -18px rgba(11,41,30,0.35)',
      },
    },
  },
  plugins: [],
};
