/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          yellow: '#f5cb58',
          orange: '#e95322',
          cream: '#f3e9b5',
          light: '#f5f5f5',
          brown: '#391713',
          'brown-light': '#5a3a2e',
          peach: '#ffdecf',
          white: '#f8f8f8',
        },
      },
      fontFamily: {
        'spartan': ['LeagueSpartan'],
      },
    },
  },
  plugins: [],
};
