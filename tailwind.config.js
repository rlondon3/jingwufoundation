/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#faf6f2',
          100: '#f2e9df',
          200: '#e6d3be',
          300: '#d9bd9d',
          400: '#cca77c',
          500: '#bf915b',
          600: '#996f3d',
          700: '#735231',
          800: '#4d3621',
          900: '#261b10',
        },
        secondary: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdb97f',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
        },
        accent: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
          800: '#854d0e',
          900: '#713f12',
        }
      },
      fontFamily: {
        sans: ['Zen Old Mincho', 'system-ui', 'sans-serif'],
        chinese: ['Zhi Mang Xing', 'ZCOOL XiaoWei', 'Noto Sans SC', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}