/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: 'var(--c-bg)',
          card:    'var(--c-surface)',
          '2':     'var(--c-surface-2)',
          hover:   'var(--c-hover)',
          border:  'var(--c-border)',
        },
        primary: {
          50:  '#eff6ff',
          100: '#dbeafe',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
        success: 'var(--c-success)',
        warning: 'var(--c-warning)',
        danger:  'var(--c-danger)',
        info:    'var(--c-info)',
      },
      borderColor: {
        'surface-border': 'var(--c-border)',
        DEFAULT: 'var(--c-border)',
      },
      textColor: {
        'base':      'var(--c-text)',
        'secondary': 'var(--c-text-2)',
        'muted':     'var(--c-text-3)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.75rem',
        sm: '0.5rem',
        lg: '1rem',
        xl: '1.25rem',
        '2xl': '1.5rem',
      },
      boxShadow: {
        card:  'var(--shadow-card)',
        modal: 'var(--shadow-modal)',
        glow:  '0 0 20px var(--c-accent-glow)',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
      animation: {
        'fade-in':  'fadeIn 0.2s ease',
        'slide-up': 'slideUp 0.25s ease',
        'scale-in': 'scaleIn 0.15s ease',
        'pulse-soft': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
