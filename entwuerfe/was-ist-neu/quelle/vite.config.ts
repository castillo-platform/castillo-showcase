import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './': a static build under a GitHub Pages sub-folder.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, cssTarget: ['safari17.5', 'chrome123', 'firefox120'] },
  server: { host: '127.0.0.1' },
});
