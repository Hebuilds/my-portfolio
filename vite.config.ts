import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5190, strictPort: false, host: 'localhost' },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
