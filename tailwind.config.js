/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './public/**/*.html',
  ],
  theme: {
    extend: {
      colors: {
        gpt: {
          bg: '#0d0d0d',
          sidebar: '#171717',
          sidebarHover: '#212121',
          card: '#212121',
          input: '#2f2f2f',
          inputBg: '#212121',
          border: '#2f2f2f',
          text: '#ececec',
          muted: '#b4b4b4',
          subtle: '#8e8e8e',
          accent: '#10a37f',
          accentHover: '#1a7f64',
          pill: '#2f2f2f',
          pillActive: '#424242',
        },
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'sound-wave': 'soundWave 1.2s ease-in-out infinite alternate',
      },
      keyframes: {
        soundWave: {
          '0%': { height: '6px' },
          '100%': { height: '24px' },
        },
      },
    },
  },
  plugins: [],
};
