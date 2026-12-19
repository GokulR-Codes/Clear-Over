import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Heavy 3D dependencies
          if (id.includes('node_modules/three')) return 'three';

          // Existing data split points
          if (id.endsWith('/data/model.json')) return 'model';
          if (id.includes('/packages/forecast/data/')) return 'snapshots';
        },
      },
    },
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    css: false,
  },
});
