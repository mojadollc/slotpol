/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: { 400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca' },
        dark: { 900: '#0a0a0f', 800: '#111118', 700: '#1a1a2e', 600: '#1e1e3a' },
        success: '#10b981', warning: '#f59e0b', danger: '#ef4444',
      },
    },
  },
  plugins: [],
}
