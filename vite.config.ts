import { defineConfig } from 'vite';
import { projects } from './src/site';

/*
 * Every page of the site. The project pages, the privacy page and 404.html are written from
 * src/site.ts by tools/pages.mjs, which runs before `npm run dev` and `npm run build`.
 */
const pages: Record<string, string> = {
  home: 'index.html',
  work: 'work/index.html',
  privacy: 'privacy/index.html',
  notfound: '404.html',
};
for (const p of projects) pages[`work-${p.id}`] = `work/${p.id}/index.html`;

export default defineConfig({
  server: { port: 5190, strictPort: false, host: 'localhost' },
  build: {
    target: 'es2022',
    rolldownOptions: { input: pages },
  },
});
