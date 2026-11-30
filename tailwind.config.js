/*
 * Unison design tokens.
 * The whole app was written against Tailwind's `slate` (neutrals) and `cyan` (accent)
 * palettes; they are remapped here onto the Unison system so every screen
 * picks up the warm-paper neutrals and the ink-blue accent.
 *   light: ground #F1F2EE · surface #FBFBF9 · ink #16181D · line #D5D8D0 · accent #2440D6
 *   dark : ground #111318 · surface #171A20 · ink #ECEDE9 · line #2A2E36 · accent #93A5FF
 */
const accent = {
  50: '#EEF1FD', 100: '#E2E7FC', 200: '#C3CDF9', 300: '#B8C4FF', 400: '#93A5FF',
  500: '#3651E0', 600: '#2440D6', 700: '#1A2FA8', 800: '#16258A', 900: '#1E2547', 950: '#151A33'
};
const red = {
  50: '#FBEAE6', 100: '#FBE3DE', 200: '#F4C3B9', 300: '#FF9A88', 400: '#FF6B54',
  500: '#D3402A', 600: '#B5321F', 700: '#9E2C1B', 800: '#6E2014', 900: '#3A1712', 950: '#24100C'
};
const amber = {
  50: '#FBF4E8', 100: '#FDEFCF', 200: '#F6ECD8', 300: '#E3CFA5', 400: '#F5B83D',
  500: '#F5B83D', 600: '#A86D12', 700: '#7E520D', 800: '#5E420A', 900: '#3A2A0C', 950: '#241A07'
};
const green = {
  50: '#E3F1E8', 100: '#DDF0E3', 200: '#BFE2CB', 300: '#8FCDA6', 400: '#5CB884',
  500: '#2C7A4B', 600: '#2C7A4B', 700: '#1F5C37', 800: '#174528', 900: '#13301F', 950: '#0C1F14'
};
const violet = {
  50: '#F4EFFC', 100: '#ECE4FA', 200: '#D8C8F4', 300: '#C2A9F0', 400: '#A98AEB',
  500: '#6D3FC8', 600: '#6D3FC8', 700: '#5631A0', 800: '#41257A', 900: '#261A40', 950: '#1A1230'
};
const teal = {
  50: '#E8F5F6', 100: '#D7EEF0', 200: '#AEDCE0', 300: '#7CC6CD', 400: '#4FB0B9',
  500: '#0E7C86', 600: '#0E7C86', 700: '#0A5E66', 800: '#08474D', 900: '#0B2A2D', 950: '#071C1E'
};
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './*.{ts,tsx}', './{components,constants,hooks,lib,utils}/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        white: '#FBFBF9',
        black: '#16181D',
        slate: {
          50: '#FBFBF9', 100: '#F1F2EE', 200: '#D5D8D0', 300: '#C4C8BE', 400: '#8E939C',
          500: '#686D76', 600: '#4A4F59', 700: '#3A3F49', 800: '#2A2E36', 850: '#1E2128',
          900: '#171A20', 950: '#111318'
        },
        gray: { 50: '#FBFBF9', 100: '#F1F2EE', 200: '#D5D8D0', 300: '#C4C8BE', 400: '#8E939C', 500: '#686D76', 600: '#4A4F59', 700: '#3A3F49', 800: '#2A2E36', 900: '#171A20', 950: '#111318' },
        cyan: accent, blue: accent, indigo: accent, sky: accent,
        red, rose: red, pink: red, fuchsia: violet,
        purple: violet, violet,
        yellow: amber, amber, orange: amber,
        green, emerald: green, lime: green,
        teal,
        ink: '#16181D',
        paper: '#FBFBF9',
        ground: '#F1F2EE',
        stage: '#111318',
        signal: '#D3402A'
      },
      fontFamily: {
        sans: ['"Red Hat Text Variable"', 'system-ui', 'sans-serif'],
        display: ['"Red Hat Display Variable"', '"Red Hat Text Variable"', 'system-ui', 'sans-serif'],
        mono: ['"Red Hat Mono Variable"', 'ui-monospace', 'monospace']
      },
      borderRadius: {
        sm: '2px', DEFAULT: '3px', md: '4px', lg: '4px', xl: '6px', '2xl': '8px', '3xl': '10px'
      },
      boxShadow: {
        sm: '0 1px 0 rgba(22,24,29,0.04)',
        DEFAULT: '0 1px 2px rgba(22,24,29,0.06)',
        md: '0 2px 6px rgba(22,24,29,0.06)',
        lg: '0 4px 14px rgba(22,24,29,0.08)',
        xl: '0 8px 24px rgba(22,24,29,0.10)',
        '2xl': '0 16px 40px rgba(22,24,29,0.16)',
        inner: 'inset 0 1px 2px rgba(22,24,29,0.06)'
      },
      letterSpacing: { tighter: '-0.035em', tight: '-0.02em', widest: '0.08em' }
    }
  }
};
