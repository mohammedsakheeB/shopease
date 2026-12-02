/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          black: '#000000',
          dark: '#18181B',
          muted: '#F4F4F5',
        },
      },
    },
  },
  plugins: [],
};
