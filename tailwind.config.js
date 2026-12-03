/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Marca institucional TecNM
        primary: {
          DEFAULT: '#1B396A',
          hover: '#13294D',
          50: '#F1F5FB',
          100: '#E3EAF4',
          200: '#C6D4E8',
          700: '#1B396A',
          800: '#13294D',
          900: '#0C1B33',
        },
        // Acento / enlaces / indicadores en curso
        accent: {
          DEFAULT: '#0284C7',
          hover: '#0369A1',
          soft: '#E0F2FE',
        },
        // Superficies
        app: '#F8FAFC',
        surface: '#FFFFFF',
        line: '#E2E8F0',
        // Semánticos de negocio
        success: { DEFAULT: '#16A34A', soft: '#DCFCE7', dark: '#15803D' },
        warning: { DEFAULT: '#D97706', soft: '#FEF3C7', dark: '#B45309' },
        danger: { DEFAULT: '#DC2626', soft: '#FEE2E2', dark: '#B91C1C' },
        info: { DEFAULT: '#2563EB', soft: '#DBEAFE', dark: '#1D4ED8' },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Plus Jakarta Sans',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        float: '0 10px 30px -12px rgb(15 23 42 / 0.18)',
      },
      keyframes: {
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(-8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'toast-in': 'toast-in 200ms ease-out',
        'fade-in': 'fade-in 150ms ease-out',
        'slide-up': 'slide-up 220ms ease-out',
      },
    },
  },
  plugins: [],
}
