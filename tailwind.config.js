/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        genshin: {
          parchment: '#ECE5D8',
          parchmentLight: '#F6F2E9',
          parchmentDark: '#DDD3BF',
          panel: '#3B4255',
          panelDark: '#2A3040',
          panelDeep: '#1E2331',
          gold: '#D3BC8E',
          goldBright: '#F2DDA8',
          goldDeep: '#A68B5B',
          primogem: '#4CC2F1',
          star5: '#FFB13F',
          star4: '#A256E1',
          star3: '#4E7CFF',
          ink: '#3B4255',
          inkMuted: '#6A7185',
        },
      },
      fontFamily: {
        genshin: [
          '"HYWenHei"',
          '"Noto Serif SC"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'Georgia',
          'serif',
        ],
        sans: [
          '"PingFang SC"',
          '"Microsoft YaHei"',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },
      boxShadow: {
        genshin: '0 4px 20px rgba(24, 28, 42, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        goldGlow: '0 0 20px rgba(255, 177, 63, 0.45), 0 0 40px rgba(211, 188, 142, 0.25)',
        purpleGlow: '0 0 18px rgba(162, 86, 225, 0.45)',
        cyanGlow: '0 0 16px rgba(76, 194, 241, 0.4)',
      },
    },
  },
  plugins: [],
};
