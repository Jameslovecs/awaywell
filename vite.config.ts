import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { travelApiPlugin } from './server/vite-api';
export default defineConfig(async ({ mode }) => ({
  plugins: [
    react(),
    mode === 'qa-fixtures'
      ? travelApiPlugin('local-fixture-key', (await import('./tests/browser-provider')).qaAPI)
      : travelApiPlugin(loadEnv(mode, process.cwd(), 'SERPAPI_').SERPAPI_API_KEY || ''),
  ],
  base: './',
  server: { port: 5189, strictPort: true },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { calendar: ['ical.js'], validation: ['zod'], react: ['react', 'react-dom'] },
      },
    },
  },
}));
