/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#142B4A',
        royal: '#356AE6',
        canvas: '#F5F7FB',
        ink: '#172B4D',
        muted: '#64748B',
        success: '#16A36A',
        warning: '#E9A23B',
        danger: '#DC5353',
        line: '#E5EAF1',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 30px rgba(20, 43, 74, 0.06)',
      },
    },
  },
  plugins: [],
};
