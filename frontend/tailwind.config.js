/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['Lora', 'Charter', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        burgundy: {
          50: '#F6EEF0',
          100: '#F0E6E9',
          200: '#E2CFD5',
          300: '#C4A3AC',
          400: '#A77D87',
          500: '#895C68',
          600: '#764D58',
          700: '#613E48',
        },
        surface: {
          bg: '#F7F5F5',
          secondary: '#F0ECEE',
          main: '#FFFFFF',
          hover: '#F3ECEF',
          selected: '#F0E6E9',
          subtle: '#F6EEF0',
          border: '#E9E1E4',
        },
        ink: {
          primary: '#30282C',
          secondary: '#71666B',
          muted: '#998D92',
        }
      },
      boxShadow: {
        'glass-sm': '0 4px 16px 0 rgba(48, 40, 44, 0.05), inset 0 1px 0 0 rgba(255, 255, 255, 0.92)',
        'glass-md': '0 12px 32px -8px rgba(48, 40, 44, 0.07), inset 0 1px 1px 0 rgba(255, 255, 255, 0.96)',
        'glass-lg': '0 20px 44px -12px rgba(48, 40, 44, 0.10), inset 0 1px 1px 0 rgba(255, 255, 255, 1)',
        'glass-pill': '0 10px 28px -6px rgba(48, 40, 44, 0.08), inset 0 1px 1px 0 rgba(255, 255, 255, 1)',
      },
      backdropBlur: {
        'xs': '2px',
        '2xl': '32px',
        '3xl': '48px',
      }
    },
  },
  plugins: [],
}
