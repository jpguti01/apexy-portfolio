import type { Config } from 'tailwindcss'
import forms from '@tailwindcss/forms'

const apexyLimeScale = {
  50: '#f9ffe8',
  100: '#f1ffc2',
  200: '#e5fb91',
  300: '#d4f56a',
  400: '#c7ee54',
  500: '#b8df3f',
  600: '#9cc84a',
  700: '#7ea815',
  800: '#607d13',
  900: '#435711',
  950: '#243008',
}

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        green: apexyLimeScale,
        emerald: apexyLimeScale,
        teal: apexyLimeScale,
        cyan: apexyLimeScale,
        sky: apexyLimeScale,
        blue: apexyLimeScale,
        // ── New design system ─────────────────────────────────────────────
        app: {
          bg:  'var(--color-bg)',
          bg2: 'var(--color-bg2)',
          bg3: 'var(--color-bg3)',
        },
        brand: {
          accent:  '#d4f56a',  // lime
          orange:  '#f5874a',
          teal:    '#d4f56a',
          red:     '#f55a5a',
          purple:  '#b57cf5',
          primary: 'var(--color-primary)', // teal — escurece para AA em fundo branco
          blue:    '#9cc84a',
          // Design 2.0 — opacity-friendly aliases that follow [data-design="2.0"] flag.
          // Each maps to rgb(var(--color-primary-rgb) / N).
          'primary-soft-5':   'rgb(var(--color-primary-rgb) / 0.05)',
          'primary-soft-10':  'rgb(var(--color-primary-rgb) / 0.10)',
          'primary-soft-15':  'rgb(var(--color-primary-rgb) / 0.15)',
          'primary-soft-20':  'rgb(var(--color-primary-rgb) / 0.20)',
          'primary-soft-30':  'rgb(var(--color-primary-rgb) / 0.30)',
          'primary-soft-40':  'rgb(var(--color-primary-rgb) / 0.40)',
          'primary-soft-50':  'rgb(var(--color-primary-rgb) / 0.50)',
          'primary-soft-70':  'rgb(var(--color-primary-rgb) / 0.70)',
        },
        border: {
          subtle: 'var(--color-border)',
          strong: 'var(--color-border-mid)',
        },
        text: {
          primary: 'var(--color-text)',   // adapta por tema (light/dark)
          muted:   'var(--color-muted)',
          faint:   'var(--color-faint)',
        },
        // "On primary" — for text/icons placed on top of bg-brand-primary.
        // Stays dark across all themes (lime/orange/teal etc are light fills).
        // HOISTED to top level so `text-on-primary` works as a Tailwind class
        // (when nested under `text`, it would require `text-text-on-primary`).
        'on-primary': 'var(--on-primary)',

        // ── Backward-compat aliases (CLAUDE.md legacy tokens) ────────────
        background: 'var(--color-bg)',
        surface:    'var(--color-surface)',
        danger:     '#f55a5a',
      },

      fontFamily: {
        // Product typography. `syne` remains as a legacy class alias.
        sans: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        syne: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Design 2.0 mono
        mono: ['var(--font-jet-mono)', 'ui-monospace', 'monospace'],
      },

      // Apple-aligned interface scale. Tracking stays neutral for a native app feel.
      fontSize: {
        xs:    ['12px', { lineHeight: '16px', letterSpacing: '0' }],
        sm:    ['14px', { lineHeight: '20px', letterSpacing: '0' }],
        base:  ['17px', { lineHeight: '24px', letterSpacing: '0' }],
        lg:    ['19px', { lineHeight: '26px', letterSpacing: '0' }],
        xl:    ['21px', { lineHeight: '28px', letterSpacing: '0' }],
        '2xl': ['24px', { lineHeight: '30px', letterSpacing: '0' }],
        '3xl': ['28px', { lineHeight: '34px', letterSpacing: '0' }],
        '4xl': ['34px', { lineHeight: '41px', letterSpacing: '0' }],
        '5xl': ['44px', { lineHeight: '50px', letterSpacing: '0' }],
        '6xl': ['54px', { lineHeight: '60px', letterSpacing: '0' }],
      },

      borderRadius: {
        // new
        card:   '14px',
        cardLg: '20px',
        // compat
        input:  '10px',
      },

      backgroundImage: {
        // Legacy fallback resolves when --gradient-primary is not set
        // (i.e. outside [data-design="2.0"]). Inside the flag, globals.css
        // overrides --gradient-primary with var(--color-primary) → var(--color-accent-deep).
        'gradient-primary': 'var(--gradient-primary, linear-gradient(135deg, #d4f56a 0%, #9cc84a 100%))',
        'gradient-accent':  'linear-gradient(135deg, #d4f56a 0%, #9cc84a 100%)',
        'gradient-orange':  'linear-gradient(135deg, #f5874a 0%, #f55a5a 100%)',
        'gradient-radial':  'radial-gradient(var(--tw-gradient-stops))',
      },

      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'float':      'float 6s ease-in-out infinite',
        'glow':       'glow 2s ease-in-out infinite alternate',
        'slide-up':   'slideUp 0.5s cubic-bezier(0.16,1,0.3,1)',
      },

      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        glow: {
          from: { filter: 'drop-shadow(0 0 8px rgba(212,245,106,0.3))' },
          to:   { filter: 'drop-shadow(0 0 24px rgba(212,245,106,0.7))' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },

      boxShadow: {
        'glow-primary':      '0 0 24px rgba(212,245,106,0.25)',
        'glow-teal':         '0 0 40px rgba(212,245,106,0.3)',
        'glow-orange':       '0 0 40px rgba(245,135,74,0.3)',
        'glow-lime':         '0 0 40px rgba(212,245,106,0.3)',
        'glow-accent':       '0 0 40px var(--accent-glow, rgba(212,245,106,0.3))',
        'card':              '0 4px 24px rgba(0,0,0,0.4)',
        'focus-ring':        '0 0 0 3px rgba(212,245,106,0.22)',
        'btn-primary':       '0 4px 16px rgba(212,245,106,0.22), 0 1px 0 rgba(255,255,255,0.08) inset',
        'btn-primary-hover': '0 6px 24px rgba(212,245,106,0.35), 0 1px 0 rgba(255,255,255,0.12) inset',
      },
    },
  },
  plugins: [forms],
}
export default config
