import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F0F4FA',
          100: '#DCE5F2',
          200: '#B9CBE5',
          300: '#8BA8D4',
          400: '#5980BD',
          500: '#355D9E',
          600: '#24457E',
          700: '#193566',
          800: '#11264D',
          900: '#0B1B36',
          950: '#061022',
        },
        royal: {
          50: '#EFF4FF',
          100: '#DBE6FE',
          200: '#BFD3FE',
          300: '#93B4FD',
          400: '#608CFA',
          500: '#3B66F5',
          600: '#2247E3',
          700: '#1B37C8',
          800: '#1B2FA1',
          900: '#1C2C7F',
        },
        gold: {
          50: '#FBF8F1',
          100: '#F5EEDB',
          200: '#EAD9B5',
          300: '#DEC188',
          400: '#D1A95E',
          500: '#C4943F',
          600: '#A9782F',
          700: '#8A5D27',
          800: '#714B25',
          900: '#5E3F22',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['var(--font-plus-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 27, 54, 0.06), 0 4px 12px rgba(11, 27, 54, 0.04)',
        elevated: '0 8px 24px rgba(11, 27, 54, 0.08), 0 2px 6px rgba(11, 27, 54, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
