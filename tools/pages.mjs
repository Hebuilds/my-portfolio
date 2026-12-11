/**
 * Writes the parts of the site that come straight from the data in src/site.ts:
 *
 *   work/<id>/index.html   a page for every project
 *   privacy/index.html     the privacy note
 *   404.html               what a wrong address shows
 *   index.html             the questions (and client words), the founder and a plain list of the
 *                          featured work, each between its generated: markers
 *   work/index.html        every project as a tile, between the generated:work markers
 *   public/sitemap.xml     every page Google should know about
 *   public/humans.txt      who made this site
 *
 * The lists are written into the HTML (and not only built by the page's script) because AI
 * tools and many search crawlers read a page without running its JavaScript.
 *
 *   node tools/pages.mjs   (also runs by itself before `npm run dev` and `npm run build`)
 *
 * Change the words in src/site.ts, never in the files this writes: they are rewritten every time.
 * Needs Node 22.18 or newer, which reads the TypeScript data file directly.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { faq, projects, reviews, site } from '../src/site.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const URL = site.url.replace(/\/$/, '');
const MADE = '<!-- Made by tools/pages.mjs from src/site.ts. Edit the words there: this file is rewritten on every build. -->';
const PRIVACY_UPDATED = '7 December 2026';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const read = (file) => readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const write = (file, text) => {
  const to = path.join(ROOT, file);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, text);
};

// The loader is styled inside each page, so it is on screen before anything else loads.
// The All work page holds the one copy; every page made here borrows it.
const workPage = read('work/index.html');
const style = workPage.match(/ {4}<style>[\s\S]*?<\/style>\n/)?.[0];
const loader = workPage.match(/ {4}<!-- Loader[\s\S]*?\n {4}<\/div>\n/)?.[0];
if (!style || !loader) throw new Error('tools/pages.mjs: could not find the loader in work/index.html');

const business = { '@type': 'ProfessionalService', '@id': `${URL}/#business`, name: site.name };
const founder = { '@type': 'Person', '@id': `${URL}/#founder`, name: site.founder.name };

function head({ title, description, url, image = `${URL}/brand/og.jpg`, imageAlt = "Noirgrid: I'm your creative web designer", index = true, jsonld = [] }) {
  const lines = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex'}" />`,
    ...(url ? [`<link rel="canonical" href="${url}" />`, `<meta property="og:url" content="${url}" />`] : []),
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Noirgrid" />',
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    ...jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`),
    '<link rel="icon" href="/favicon.ico" sizes="48x48" />',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
    '<link rel="icon" href="/brand/icon-192.png" type="image/png" sizes="192x192" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    '<link rel="manifest" href="/site.webmanifest" />',
    '<link rel="author" href="/humans.txt" />',
    '<link rel="preload" href="/fonts/BarlowCondensed-900.woff2" as="font" type="font/woff2" crossorigin />',
    '<link rel="preload" href="/fonts/SpaceGrotesk-500.woff2" as="font" type="font/woff2" crossorigin />',
  ];
  return `<!doctype html>
${MADE}
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#A6D800" />
    <meta name="color-scheme" content="light" />
${lines.map((l) => `    ${l}`).join('\n')}
    <script>
      document.documentElement.classList.add('js', 'is-loading');
    </script>
${style}  </head>`;
}

function page(top, main, { cta = true } = {}) {
  return `${top}
  <body>
${loader}
    <main id="main">
${main}${
    cta
      ? `
      <!-- Call to action (filled in by src/ui/shell.ts, shared by every page) -->
      <section class="cta band band--lime on-lime" id="book" data-cta></section>
`
      : ''
  }    </main>

    <footer class="footer band band--ink" data-footer></footer>

    <script type="module" src="/src/page.ts"></script>
  </body>
</html>
`;
}

const homeLink = `        <a class="whero__home" href="/" aria-label="Noirgrid, back to the home page">
          <span aria-hidden="true">←</span>
          <span class="logo-chip"><img src="/brand/02_noirgrid_dark_horizontal.png" alt="Noirgrid" width="3000" height="750" data-logo-target /></span>
        </a>`;

const tagsOf = (p) =>
  p.tags
    .split('•')
    .map((t) => t.trim())
    .filter(Boolean);

/* ---------- a page for every project ---------- */

function projectPage(p, i) {
  const url = `${URL}/work/${p.id}/`;
  const next = projects[(i + 1) % projects.length];
  const description = p.blurb.length > 158 ? `${p.blurb.slice(0, p.blurb.lastIndexOf(' ', 155))}…` : p.blurb;
  const go = p.link
    ? `<a class="btn btn--lime" href="${esc(p.link)}" target="_blank" rel="noopener">Visit the live site <i aria-hidden="true">↗</i></a>`
    : '<p class="pbody__quiet hand">no public link for this one</p>';
  const top = head({
    title: `${p.title}, a website by Noirgrid`,
    description,
    url,
    image: `${URL}${p.share}`,
    imageAlt: `${p.title}: the website`,
    jsonld: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Noirgrid', item: `${URL}/` },
          { '@type': 'ListItem', position: 2, name: 'All work', item: `${URL}/work/` },
          { '@type': 'ListItem', position: 3, name: p.title, item: url },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: p.title,
        description: p.blurb,
        url,
        image: `${URL}${p.share}`,
        dateCreated: p.year,
        keywords: tagsOf(p).join(', '),
        creator: business,
        author: founder,
      },
    ],
  });
  const main = `      <!-- 01 Title -->
      <section class="whero phero band band--lime on-lime" id="top">
${homeLink}
        <div class="whero__inner">
          <nav class="crumbs eyebrow" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/work/">All work</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.title)}</span></nav>
          <h1 class="phero__title d"><span data-letters="1.2" data-manual>${esc(p.title)}</span></h1>
          <p class="phero__tags">${[...tagsOf(p), p.year].map((t) => `<span>${esc(t)}</span>`).join('')}</p>
        </div>
      </section>

      <!-- 02 The project -->
      <section class="pbody band band--ink" id="work">
        <div class="dip dip--lime"></div>
        <div class="pbody__media">
          <i class="tape" aria-hidden="true"></i>
          <div class="vframe" data-video>
            <img src="${esc(p.image)}" alt="${esc(p.title)}: the website, recorded" width="1280" height="826" decoding="async" />
            <video muted loop playsinline preload="none" data-src="${esc(p.video)}" aria-hidden="true" tabindex="-1"></video>
            <button class="vframe__play" type="button" data-play hidden>Play</button>
          </div>
        </div>
        <div class="pbody__grid">
          <div class="pbody__story">
            <h2 class="eyebrow">The project</h2>
${p.story.map((t) => `            <p>${esc(t)}</p>`).join('\n')}${noteOf(p)}
          </div>
          <div class="pbody__built">
            <h2 class="eyebrow">What I built</h2>
            <ul>
${p.built.map((b) => `              <li>${esc(b)}</li>`).join('\n')}
            </ul>
            ${go}
          </div>
        </div>
        <div class="pbody__stills" aria-hidden="true">
          <img src="${esc(p.stills[0])}" alt="" width="800" height="516" loading="lazy" decoding="async" />
          <img src="${esc(p.stills[1])}" alt="" width="800" height="516" loading="lazy" decoding="async" />
        </div>
        <nav class="pnext" aria-label="More work">
          <a class="pnext__go" href="/work/${next.id}/"><span class="eyebrow">Next project</span><span class="pnext__name d">${esc(next.title)} <i aria-hidden="true">→</i></span></a>
          <a class="pnext__all" href="/work/">See all ${projects.length} projects</a>
        </nav>
      </section>
`;
  return page(top, main);
}

/** the founder's note under a project's story */
function noteOf(p) {
  if (!p.note) return '';
  return `
            <figure class="pnote">
              <blockquote class="pnote__say">${esc(p.note)}</blockquote>
              <figcaption class="pnote__by"><b>${esc(site.founder.name)}</b><span>Founder of Noirgrid</span></figcaption>
            </figure>`;
}

/* ---------- privacy ---------- */

function privacyPage() {
  const email = site.web3formsKey
    ? '\n          <p>If you choose “Send by email”, the same details go to Web3Forms, a form service that forwards them to my inbox.</p>'
    : '';
  const top = head({
    title: 'Privacy, Noirgrid',
    description: 'What the Noirgrid website does with your details: the booking form, visitor statistics and cookies, in plain words.',
    url: `${URL}/privacy/`,
  });
  const main = `      <!-- 01 Title -->
      <section class="whero band band--lime on-lime" id="top">
${homeLink}
        <div class="whero__inner">
          <p class="eyebrow">This site keeps nothing about you</p>
          <h1 class="whero__title d"><span data-letters="1.3" data-manual>Privacy</span></h1>
          <p class="whero__sub hand">updated ${PRIVACY_UPDATED}</p>
        </div>
      </section>

      <!-- 02 The details -->
      <section class="pbody band band--ink">
        <div class="dip dip--lime"></div>
        <div class="prose">
          <h2>Who I am</h2>
          <p>Noirgrid is a one-person web studio in Kigali, Rwanda. Questions about this page: WhatsApp <a data-wa href="#">${esc(site.whatsappDisplay)}</a>.</p>
          <h2>The booking form</h2>
          <p>What you type in the form (your name, your number or email, your message) is written into a WhatsApp message on your own phone or computer. Nothing is sent until you press send in WhatsApp, and this website does not store it.</p>${email}
          <p>Your browser also keeps two small things for the length of your visit: what you typed in the form, so it is still there if you close it, and whether you closed the review note. Both stay on your device and are cleared when you close the tab.</p>
          <h2>What I do with your details</h2>
          <p>I use them only to answer you and to plan and build your website. I do not sell them or share them with anyone. Ask me on WhatsApp at any time to see or delete what I have.</p>
          <h2>Visitor statistics</h2>
          <p>The site counts visits with Vercel Web Analytics, so I can see how many people come and which pages they open. It uses no cookies and does not follow you to other sites; I only see anonymous totals.</p>
          <h2>Cookies</h2>
          <p>This site sets no cookies and shows no ads.</p>
          <h2>Other sites</h2>
          <p>Links to WhatsApp, Instagram, TikTok and Google take you to those services, and their own privacy rules apply there.</p>
        </div>
      </section>
`;
  return page(top, main);
}

/* ---------- a wrong address ---------- */

function lostPage() {
  const top = head({ title: 'Page not found, Noirgrid', description: 'This page does not exist. The work is one click away.', index: false });
  const main = `      <section class="whero lost band band--lime on-lime" id="top">
${homeLink}
        <div class="whero__inner">
          <p class="eyebrow">Error 404 · page not found</p>
          <h1 class="whero__title d"><span data-letters="1.3" data-manual>Lost?</span></h1>
          <p class="whero__sub hand">this page isn’t here, but the work is</p>
          <div class="lost__btns">
            <a class="btn btn--ink" href="/">Home <i aria-hidden="true">→</i></a>
            <a class="btn btn--line" href="/work/">All work</a>
          </div>
        </div>
      </section>
`;
  return page(top, main, { cta: false });
}

/* ---------- the questions on the home page ---------- */

function faqBlock() {
  const tilt = [-1.8, 1.4, -1, 1.8, -1.4, 1];
  const words = reviews.length
    ? `        <div class="kind">
          <h2 class="kind__title d"><span data-letters>Kind words</span></h2>
          <div class="kind__list">
${reviews
  .map((r, i) => {
    const p = r.project ? projects.find((x) => x.id === r.project) : null;
    return `            <figure class="kind__card" style="--r:${tilt[i % tilt.length]}deg">
              <i class="tape" aria-hidden="true"></i>
              <blockquote>${esc(r.quote)}</blockquote>
              <figcaption><b>${esc(r.name)}</b><span>${esc(r.role)}</span>${p ? `<a href="/work/${p.id}/">${esc(p.title)} →</a>` : ''}</figcaption>
            </figure>`;
  })
  .join('\n')}
          </div>
        </div>
`
    : '';
  return `      <section class="faq band band--ink" id="faq">
${words}        <div class="faq__wrap">
          <h2 class="faq__title d"><span data-letters>Questions?</span></h2>
          <div class="faq__list">
${faq
  .map(
    ({ q, a }) => `            <details class="qa">
              <summary><span>${esc(q)}</span><i aria-hidden="true"></i></summary>
              <p>${esc(a)}</p>
            </details>`,
  )
  .join('\n')}
          </div>
          <p class="faq__more hand">something else? <a data-wa href="#">ask me on WhatsApp</a></p>
        </div>
      </section>
`;
}

/* ---------- the founder, on the home page ---------- */

function founderBlock() {
  const f = site.founder;
  const pic = f.photo
    ? `<span class="founder__cut"><img class="founder__photo" src="${esc(f.photo)}" alt="${esc(f.name)}, founder of Noirgrid" width="880" height="768" loading="lazy" decoding="async" /></span>`
    : '<img class="founder__mark" src="/brand/n-mark.svg" alt="" width="100" height="100" loading="lazy" decoding="async" />';
  return `        <div class="founder" id="founder">
          <figure class="founder__pic${f.photo ? ' has-photo' : ''}">${pic}</figure>
          <div class="founder__text">
            <p class="eyebrow">Founded by</p>
            <h2 class="founder__name d" data-letters>${esc(f.name)}</h2>
            <p class="founder__role">${esc(f.role)} · Kigali, Rwanda</p>
            <p class="founder__say">${esc(f.say)}</p>
            <a class="btn btn--line founder__link" href="${esc(f.linkedin)}" target="_blank" rel="noopener me">LinkedIn <i aria-hidden="true">↗</i></a>
          </div>
        </div>
`;
}

/* ---------- featured work, as plain links (the carousel script replaces this) ---------- */

function featuredBlock() {
  return `          <ol class="feat__plain">
${projects
  .filter((p) => p.featured)
  .slice(0, 3)
  .map(
    (p) => `            <li>
              <a href="/work/${p.id}/"><img src="${esc(p.thumb)}" alt="" width="480" height="310" loading="lazy" decoding="async" /><h3 class="d">${esc(p.title)}</h3></a>
              <p>${esc(p.tags.split('•').map((t) => t.trim()).join(' · '))}</p>
              <p>${esc(p.blurb)}</p>
            </li>`,
  )
  .join('\n')}
          </ol>
`;
}

/* ---------- every project, on the All work page ---------- */

function workBlock() {
  const tilts = [-1.6, 1.3, -0.9, 1.7, -1.3, 1, -1.5];
  return projects
    .map((p, i) => {
      const tags = tagsOf(p)
        .map((t) => `<span>${esc(t)}</span>`)
        .join('');
      const go = p.link
        ? `<a class="btn btn--lime wtile__go" href="${esc(p.link)}" target="_blank" rel="noopener">Visit site <i aria-hidden="true">↗</i></a>`
        : '<p class="wtile__quiet hand">no public link for this one</p>';
      return `          <article class="wtile">
            <div class="wtile__media" style="--r:${tilts[i % tilts.length]}deg">
              <span class="wtile__no d" aria-hidden="true">${i + 1}</span>
              <div class="vframe" data-video>
                <img src="${esc(p.image)}" alt="${esc(p.title)}: a recording of the site" width="1280" height="826" loading="lazy" decoding="async" />
                <video muted loop playsinline preload="none" data-src="${esc(p.video)}" aria-hidden="true" tabindex="-1"></video>
                <button class="vframe__play" type="button" data-play hidden>Play</button>
              </div>
            </div>
            <div class="wtile__body">
              <h2 class="wtile__title d"><a href="/work/${esc(p.id)}/">${esc(p.title)}</a></h2>
              <p class="wtile__tags">${tags}</p>
              <p class="wtile__blurb">${esc(p.blurb)}</p>
              <div class="wtile__btns">
                <a class="btn btn--line wtile__more" href="/work/${esc(p.id)}/">The story <i aria-hidden="true">→</i></a>
                ${go}
              </div>
            </div>
          </article>`;
    })
    .join('\n');
}

/** puts text between <!-- generated:name … --> and <!-- /generated:name --> in a page */
function fill(file, name, text) {
  const html = read(file);
  const start = html.indexOf(`<!-- generated:${name}`);
  const end = html.indexOf(`<!-- /generated:${name} -->`);
  if (start < 0 || end < start) throw new Error(`tools/pages.mjs: the generated:${name} markers are missing from ${file}`);
  const indent = html.slice(html.lastIndexOf('\n', end) + 1, end);
  write(file, html.slice(0, html.indexOf('\n', start) + 1) + text + indent + html.slice(end));
}

/* ---------- write it all ---------- */

// a project taken out of src/site.ts loses its page too (only folders this script made are touched)
for (const dir of readdirSync(path.join(ROOT, 'work'), { withFileTypes: true })) {
  if (!dir.isDirectory() || projects.some((p) => p.id === dir.name)) continue;
  const file = path.join(ROOT, 'work', dir.name, 'index.html');
  if (existsSync(file) && readFileSync(file, 'utf8').includes('Made by tools/pages.mjs')) rmSync(path.join(ROOT, 'work', dir.name), { recursive: true });
}
projects.forEach((p, i) => write(`work/${p.id}/index.html`, projectPage(p, i)));
write('privacy/index.html', privacyPage());
write('404.html', lostPage());

const home = read('index.html');
const start = home.indexOf('      <!-- generated:faq');
const endMark = '      <!-- /generated:faq -->';
const end = home.indexOf(endMark);
if (start < 0 || end < start) throw new Error('tools/pages.mjs: the generated:faq markers are missing from index.html');
const open = home.slice(start, home.indexOf('\n', start) + 1);
write('index.html', home.slice(0, start) + open + faqBlock() + home.slice(end));

fill('index.html', 'founder', founderBlock());
fill('index.html', 'featured', featuredBlock());
fill('work/index.html', 'work', workBlock() + '\n');
write('work/index.html', read('work/index.html').replace(/(<p class="whero__sub hand" data-count>)[^<]*(<\/p>)/, `$1${projects.length} projects, each one live$2`));

write(
  'public/humans.txt',
  `/* TEAM */
Founder, design and code: ${site.founder.name}
Studio: ${site.name}
Site: ${URL}
LinkedIn: ${site.founder.linkedin}
From: Kigali, Rwanda

/* SITE */
Made by hand, from one desk in Kigali.
`,
);

const urls = ['/', '/work/', ...projects.map((p) => `/work/${p.id}/`), '/privacy/'];
write(
  'public/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${URL}${u}</loc></url>`).join('\n')}
</urlset>
`,
);

console.log(`pages: ${projects.length} projects, privacy, 404, ${faq.length} questions, ${reviews.length} reviews, sitemap of ${urls.length}`);
