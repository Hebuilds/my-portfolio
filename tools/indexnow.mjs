/**
 * Tells Bing (and the other IndexNow search engines: Yandex, Seznam, Naver…) that the site has
 * changed, so new and updated pages are read within hours instead of weeks. Bing's index is
 * also what ChatGPT's search reads.
 *
 *   node tools/indexnow.mjs      after a deploy is live: sends every page in the sitemap
 *
 * The key is the file public/ac750bdfa6f57572608094461697bacd.txt; search engines fetch it to check the ping
 * really comes from this site. Keep that file. Nothing here ships with the site.
 */
const SITE = 'https://noirgrid.dev';
const KEY = 'ac750bdfa6f57572608094461697bacd';

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: ${urlList.length} pages sent, answer ${res.status} ${res.statusText}`);
