import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5189, strictPort: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { calendar: ['ical.js'], validation: ['zod'], react: ['react', 'react-dom'] },
      },
    },
  },
});
