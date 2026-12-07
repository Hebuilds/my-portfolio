/**
 * Makes the picture that shows when the site is shared (WhatsApp, Instagram, Google…).
 *
 *   node tools/og.mjs                    from the live site
 *   node tools/og.mjs http://localhost:5199
 *
 * Opens the home page at 1200 × 630, waits for the hero to finish arriving and saves
 * public/brand/og.jpg. Needs Google Chrome on this machine.
 */
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const url = process.argv[2] || 'https://noirgrid.dev/';

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  defaultViewport: { width: 1200, height: 630, deviceScaleFactor: 1 },
  args: ['--hide-scrollbars', '--mute-audio'],
});
const page = await browser.newPage();
await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
await page.waitForFunction(() => !document.documentElement.classList.contains('is-loading'), { timeout: 30000 });
await new Promise((r) => setTimeout(r, 3500));
// the floating buttons belong to the page, not to its picture
await page.addStyleTag({ content: '.fab, .tab, .rate { display: none !important; }' });
await page.screenshot({ path: 'public/brand/og.jpg', type: 'jpeg', quality: 88 });
await browser.close();
console.log('public/brand/og.jpg written');
