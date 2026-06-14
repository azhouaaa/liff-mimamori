import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefbf3',
          100: '#d6f7e2',
          200: '#afedc7',
          300: '#7ddca3',
          400: '#49c77c',
          500: '#22b45d',
          600: '#14944a',
          700: '#11763d',
          800: '#105d34',
          900: '#0e4d2c',
        },
        ink: '#1f2937',
        soft: '#f7f8f7',
        help: '#f97316',
      },
      boxShadow: {
        card: '0 10px 30px rgba(15, 23, 42, 0.08)',
        soft: '0 4px 18px rgba(15, 23, 42, 0.06)',
      },
      borderRadius: {
        panel: '24px',
      },
    },
  },
  plugins: [],
};

export default config;
