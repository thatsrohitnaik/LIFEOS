/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#e8ebf1',
        'surface-deep': '#d3d7e0',
        ink: '#2f3440',
        'ink-soft': '#6b7280',
        accent: '#4f7cff',
      },
      boxShadow: {
        neu: '8px 8px 16px #c5c9d1, -8px -8px 16px #ffffff',
        'neu-sm': '4px 4px 8px #c9cdd5, -4px -4px 8px #ffffff',
        'neu-inset': 'inset 5px 5px 10px #c5c9d1, inset -5px -5px 10px #ffffff',
      },
    },
  },
  plugins: [],
};
