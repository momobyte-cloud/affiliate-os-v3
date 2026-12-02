/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090B',
        surface: '#121215',
        borderDark: '#27272A',
        emeraldAccent: '#10B981'
      }
    }
  },
  plugins: []
};
