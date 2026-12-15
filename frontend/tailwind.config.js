/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          DEFAULT: '#194350',
          light: '#235868',
          dark: '#12313B',
          deep: '#0D232A',
        },
        coral: {
          DEFAULT: '#FF8882',
          light: '#FFA49F',
          dark: '#E86E68',
        },
        peach: {
          DEFAULT: '#FFC2B4',
          soft: '#FFE5DF',
          light: '#FFF2EF',
        },
        sage: {
          DEFAULT: '#9DBEB8',
          light: '#D5E5E2',
          soft: '#EEF5F3',
          dark: '#799F98',
        },
        canvas: {
          DEFAULT: '#FAF9F6',
          card: '#FFFFFF',
        },
      },
      fontFamily: {
        brand: ['"Jersey 10"', 'sans-serif'],
        accent: ['"Lobster Two"', 'cursive'],
        serif: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(25, 67, 80, 0.06), 0 1px 4px -1px rgba(25, 67, 80, 0.04)',
        card: '0 10px 28px -6px rgba(25, 67, 80, 0.10), 0 2px 8px -2px rgba(25, 67, 80, 0.05)',
        elevated: '0 20px 44px -12px rgba(25, 67, 80, 0.18), 0 4px 12px -2px rgba(25, 67, 80, 0.07)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
