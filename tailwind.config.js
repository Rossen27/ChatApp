import { heroui } from '@heroui/react';

export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
    './node_modules/@heroui/react/**/*.{js,jsx}',
    './node_modules/@heroui/theme/dist/**/*.{js,jsx}',
  ],
  plugins: [heroui()],
  theme: {
    extend: {
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'slide-in': 'slide-in 0.3s ease-out both',
        'glow': 'glow 2s ease-in-out infinite',
      },
    },
  },
};