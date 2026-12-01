/** Couleurs pilotées par variables CSS (thèmes sombre / clair). */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        elevated: v('elevated'),
        hover: v('hover'),
        line: v('line'),
        fg: v('fg'),
        muted: v('muted'),
        subtle: v('subtle'),
        accent: v('accent'),
        brand: v('brand'),
        violet: v('violet'),
        success: v('success'),
        danger: v('danger'),
        warning: v('warning')
      },
      fontFamily: {
        sans: ['"Segoe UI Variable"', '"Segoe UI"', 'Roboto', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: { card: '0 1px 2px rgb(0 0 0 / 0.25)' },
      keyframes: {
        fadein: { from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } }
      },
      animation: { fadein: 'fadein .18s ease-out' }
    }
  },
  plugins: []
}
