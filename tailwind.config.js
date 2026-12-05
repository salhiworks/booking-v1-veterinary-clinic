/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Art direction: a neighbourhood clinic notice board. Oat paper, near-black green ink,
        // marigold for action and "today" (ink text on it, never white), deep green for links.
        page: '#F6F1E7',
        band: '#EADFC8',
        paper: '#FBF8F1',
        ink: { DEFAULT: '#1F2622', muted: '#4A524C', soft: '#5B625C' },
        primary: { DEFAULT: '#E3A21A', dark: '#CA8A0C', tint: '#F6E5B8' },
        accent: { DEFAULT: '#2E4A3B', dark: '#20352A', soft: '#DFE7DB' },
        line: 'rgb(31 38 34 / 0.16)',
        danger: { DEFAULT: '#A32727', soft: '#F8E7E2' },
        warn: { DEFAULT: '#7A4A00', soft: '#F8EBCF' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(31,38,34,0.05), 0 8px 24px -14px rgba(31,38,34,0.18)',
        lift: '0 2px 4px rgba(31,38,34,0.06), 0 22px 44px -24px rgba(31,38,34,0.32)',
      },
      maxWidth: { site: '78rem' },
      keyframes: {
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        slidein: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
      },
      animation: {
        fade: 'fade 150ms ease-out',
        slidein: 'slidein 200ms ease-out',
      },
    },
  },
  plugins: [],
}
