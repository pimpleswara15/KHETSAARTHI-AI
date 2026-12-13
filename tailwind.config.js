/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // KhetSaarthi palette: cream (surfaces) / forest (structure) /
        // coral (action) / sage (AI highlights).
        cream: {
          DEFAULT: '#F3EDE2',
          soft: '#FBF8F1',
          deep: '#EAE3D6',
        },
        forest: {
          DEFAULT: '#2D4838',
          deep: '#1E3227',
          light: '#3F5F4B',
        },
        coral: {
          DEFAULT: '#E27D60',
          hover: '#EE9075',
          ink: '#A9522F',
          deep: '#8F4223',
          soft: '#F7DCD1',
        },
        sage: {
          DEFAULT: '#D9E7DC',
          light: '#E9F1EA',
          pale: '#EAE3D6',
          muted: '#E9F1EA',
          soft: '#E9F1EA',
          mid: '#8FBF9E',
        },
        // Warm card white so surfaces read as cream rather than stark white.
        white: '#FBF8F1',
        positive: '#3F6B52',
        danger: '#A83324',
        // legacy aliases kept so existing classes keep working
        canopy: '#1E3227',
        emerald: {
          DEFAULT: '#5F9174',
          soft: '#D9E7DC',
        },
        leaf: {
          DEFAULT: '#2D4838',
          hover: '#3F5F4B',
          soft: '#E9F1EA',
        },
        harvest: {
          DEFAULT: '#E27D60',
          deep: '#A9522F',
          soft: '#F7DCD1',
        },
        terracotta: {
          DEFAULT: '#C9503A',
          deep: '#A83324',
          soft: '#F9EAE4',
        },
        ivory: '#F3EDE2',
        ink: '#2D4838',
        slate2: '#566356',
        mutedink: '#7C8A7E',
        charcoal: '#2D4838',
        champagne: '#E27D60',
        amberRisk: '#E27D60',
        muted: '#7C8A7E',
        canvas: '#EAE3D6',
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
        card: '0 1px 2px rgba(45,72,56,0.05), 0 8px 24px -12px rgba(45,72,56,0.18)',
        lift: '0 18px 40px -18px rgba(45,72,56,0.35)',
      },
    },
  },
  plugins: [],
};
