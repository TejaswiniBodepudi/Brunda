/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Official TEJSTITCH Indian Boutique Palette (preserving all Phase 1 tokens)
        tejstitch: {
          wine: '#641E36',
          burgundy: '#842D49',
          cream: '#FFF9F2',
          ivory: '#FAF5EC',
          beige: '#EDE2D5',
          rose: '#D9A6A6',
          gold: '#B68D40',
          goldLight: '#F6EEDB',
          terracotta: '#B85A3A',
          deepgreen: '#1B4D3E',
          charcoal: '#252225',
          white: '#FFFFFF',
        },
        // Preserved legacy tokens for prototype backward-compatibility
        brand: {
          50: '#FFF9F2',
          100: '#EDE2D5',
          200: '#E5D3C0',
          300: '#D9A6A6',
          400: '#B86A7D',
          500: '#842D49',
          600: '#641E36',
          700: '#52172B',
          800: '#3D1120',
          900: '#252225',
          dark: '#252225',
          card: '#FFFFFF',
          accent: '#641E36',
          gold: '#C5A880',
        },
        fashion: {
          cream: '#FFF9F2',
          sand: '#EDE2D5',
          charcoal: '#252225',
          obsidian: '#181518',
          border: '#E5D9CA',
          muted: '#6E666B',
        },
        marigold: { 50: '#FFFBEB', 100: '#FEF3C7', 500: '#F59E0B', 600: '#D97706', 700: '#B45309' },
        rani: { 50: '#FDF2F8', 100: '#FCE7F3', 500: '#EC4899', 600: '#D81B60', 700: '#BE185D' },
        mehendi: { 50: '#F0FDF4', 100: '#DCFCE7', 600: '#16A34A', 700: '#15803D', 800: '#166534' },
        peacock: { 50: '#F0F9FF', 100: '#E0F2FE', 500: '#06B6D4', 600: '#0288D1', 700: '#0369A1' },
        plum: { 50: '#FAF5FF', 100: '#F3E8FF', 600: '#9333EA', 700: '#6A1B9A', 800: '#581C87' },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'Cambria', 'serif'],
        sans: ['Inter', 'Poppins', 'Noto Sans Telugu', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        fashion: '0 4px 20px -2px rgba(37, 34, 37, 0.08)',
        'fashion-lg': '0 12px 36px -4px rgba(100, 30, 54, 0.14)',
      },
    },
  },
  plugins: [],
};
