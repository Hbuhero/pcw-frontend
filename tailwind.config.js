/** @type {import('tailwindcss').Config} */
// Every value points at an eAttendance token (src/styles/eattendance/*.css), so utilities
// follow the dark/light theme switch on <html data-theme>.
const tone = (v) => `color-mix(in oklab, var(${v}) calc(<alpha-value> * 100%), transparent)`;

module.exports = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./src/**/*.{html,ts}'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      accent: { DEFAULT: tone('--accent'), on: 'var(--accent-on)' },
      green: tone('--green'),
      amber: tone('--amber'),
      rose: tone('--rose'),
      violet: tone('--violet'),
      ink: {
        1: 'var(--text-1)',
        2: 'var(--text-2)',
        3: 'var(--text-3)',
        4: 'var(--text-4)',
      },
      glass: { DEFAULT: 'var(--glass)', 2: 'var(--glass-2)', hi: 'var(--glass-hi)', border: 'var(--glass-border)' },
      drawer: 'var(--drawer)',
      scrim: 'var(--scrim)',
      rule: { DEFAULT: 'var(--rule)', dash: 'var(--rule-dash)' },
      track: 'var(--track)',
    },
    extend: {
      fontFamily: {
        sans: ['Google Sans', 'Google Sans Text', 'Manrope', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: 'var(--r-card)',
        tile: 'var(--r-tile)',
        inner: 'var(--r-inner)',
        panel: 'var(--r-panel)',
        nav: 'var(--r-nav)',
        sub: 'var(--r-subnav)',
        icon: 'var(--r-icon)',
        pill: 'var(--r-pill)',
      },
      boxShadow: {
        hi: 'var(--shadow-inset-hi)',
        accent: 'var(--shadow-accent)',
        pop: 'var(--shadow-pop)',
        ring: 'var(--ring-focus)',
      },
      spacing: {
        sidebar: 'var(--sidebar-w)',
        drawer: 'var(--drawer-w)',
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)',
      },
      animation: {
        fadeIn: 'fadeIn var(--dur-view) ease-out',
        riseIn: 'riseIn var(--dur-pop) var(--ease-out)',
        slideIn: 'slideIn var(--dur-drawer) var(--ease-out)',
      },
      backdropBlur: {
        card: 'var(--blur-card)',
        menu: 'var(--blur-menu)',
        drawer: 'var(--blur-drawer)',
      },
    },
  },
  plugins: [],
};
