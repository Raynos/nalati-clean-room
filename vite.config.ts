import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  server: { host: true, port: 26183, strictPort: true },
  optimizeDeps: { exclude: ['@dimforge/rapier3d-compat'] },
});
