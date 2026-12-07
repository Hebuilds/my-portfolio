import { defineConfig } from 'vite';

// Two pages: the home page and the separate All work page.
export default defineConfig({
  server: { port: 5190, strictPort: false, host: 'localhost' },
  build: {
    target: 'es2022',
    rolldownOptions: { input: { home: 'index.html', work: 'work/index.html' } },
  },
});
