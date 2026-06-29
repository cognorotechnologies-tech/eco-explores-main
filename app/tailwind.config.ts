import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#2C3E35',
        teal: { DEFAULT: '#3D9B84', light: '#6ECFB5' },
        gold: { DEFAULT: '#D4A22E', light: '#F5CC5A' },
        terra: '#B85C30',
        mist: '#F7F3EC',
        deep: '#1A2420',
        trail: '#4A5568',
        cream: '#FBF9F4'
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace']
      },
      fontSize: {
        'display-xl': ['clamp(48px, 7vw, 96px)', { lineHeight: '1.0', letterSpacing: '0' }],
        'display-lg': ['clamp(36px, 5vw, 72px)', { lineHeight: '1.05', letterSpacing: '0' }],
        'display-md': ['clamp(28px, 4vw, 52px)', { lineHeight: '1.1', letterSpacing: '0' }],
        'display-sm': ['clamp(22px, 3vw, 36px)', { lineHeight: '1.2', letterSpacing: '0' }],
        'body-lg': ['18px', { lineHeight: '1.8' }],
        'body-md': ['16px', { lineHeight: '1.75' }],
        'body-sm': ['14px', { lineHeight: '1.7' }],
        label: ['11px', { lineHeight: '1.5', letterSpacing: '0.2em' }]
      },
      spacing: {
        section: '56px',
        'section-sm': '40px'
      },
      boxShadow: {
        card: '0 2px 16px rgba(44,62,53,0.06), 0 8px 32px rgba(44,62,53,0.04)',
        'card-hover': '0 8px 40px rgba(44,62,53,0.12), 0 20px 60px rgba(44,62,53,0.08)',
        modal: '0 24px 80px rgba(26,36,32,0.25)'
      },
      borderRadius: {
        btn: '6px',
        card: '12px',
        modal: '16px'
      },
      transitionTimingFunction: {
        eco: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
      }
    }
  },
  plugins: []
};

export default config;
