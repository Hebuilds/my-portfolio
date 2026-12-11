/**
 * Everything you will want to change lives in this one file:
 * contact details, the project list, and the kinds of website offered.
 */

export const site = {
  name: 'Noirgrid',
  city: 'Kigali, Rwanda',
  /** where this site lives (also in the structured data at the top of index.html) */
  url: 'https://noirgrid.dev',

  /** WhatsApp number in international format, digits only (no "+", no spaces). */
  whatsapp: '250789901219',
  whatsappDisplay: '+250 789 901 219',

  /** Shown in the footer and used for "write by email" links. Leave '' to hide them. */
  email: '',

  /**
   * Web3Forms access key (free at web3forms.com). Leave '' and the form only
   * composes a WhatsApp message. Paste the key and every request is also
   * delivered to your inbox.
   */
  web3formsKey: '',

  /**
   * Google's own "write a review" link for the Noirgrid business profile (visitors sign in to
   * Google, then the review box opens). Leave '' to hide the review banner and link.
   * There is deliberately no map link anywhere on the site: the profile's pin is a home address.
   */
  google: {
    review: 'https://search.google.com/local/writereview?placeid=ChIJ5RPnT5WHUUMRvresYcj00CU',
  },

  /**
   * The person behind Noirgrid, shown on the home page ("Founded by"), under every project and
   * in the structured data search engines read. photo: a transparent cut-out in /public/brand,
   * about 880 × 768 ('' = the N-mark stands in).
   */
  founder: {
    name: 'Yves Hirwa',
    role: 'Founder, creative developer and web designer',
    say: 'I founded Noirgrid in Kigali, Rwanda. I design every page and write every line of code myself, so the person you talk to is the person who builds your website.',
    linkedin: 'https://www.linkedin.com/in/yves-hirwa-a2b22143b/',
    photo: '/brand/yves-hirwa.webp',
  },

  socials: [
    { label: 'Instagram', href: 'https://www.instagram.com/noirgrid.rw/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@noirgrid' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/yves-hirwa-a2b22143b/' },
  ],
};

export interface Project {
  id: string;
  title: string;
  /** small line above the title */
  tags: string;
  year: string;
  /** one or two sentences, shown under the title */
  blurb: string;
  /** live address. '' = the tile does not link anywhere */
  link: string;
  /** still picture in /public/work (also the video's first frame). '' = drawn placeholder */
  image: string;
  /** the poster as a JPEG, for link previews (WhatsApp, Instagram, Facebook); the pages use the WebP */
  share: string;
  /** small version of the still, used for the round project buttons on the home page */
  thumb: string;
  /** looping screen recording in /public/work. '' = still picture only */
  video: string;
  /** two more stills from the recording, used around the page */
  stills: [string, string];
  /** shown on the home page (keep it to three); the rest appear on the All work page */
  featured?: boolean;
  /** the project's own page (/work/<id>/): a few short paragraphs about it */
  story: string[];
  /** the project's own page: what was made, one short line each */
  built: string[];
  /** the founder's note under the story: why it was made, in the founder's own words */
  note?: string;
}

/** the pages show the light WebP copies (made by tools/webp.mjs); link previews get the JPEG */
const media = (id: string) => ({
  image: `/work/${id}.webp`,
  share: `/work/${id}.jpg`,
  thumb: `/work/${id}-s.webp`,
  video: `/work/${id}.mp4`,
  stills: [`/work/${id}-b.webp`, `/work/${id}-c.webp`] as [string, string],
});

/*
 * The previews are recorded from the live sites with `node tools/capture.mjs`.
 * To add a project: add it here and in that script, then run the script.
 */
export const projects: Project[] = [
  {
    id: 'ibg',
    title: 'IBG CBC',
    tags: 'Platform • Live auction • Donations',
    year: '2026',
    blurb:
      'The home of the Intercultural Bridge Group in Kigali: programmes, stories and community, plus an art auction where people bid from their phones and follow the live finale.',
    link: 'https://ibgcbc.org',
    ...media('ibg'),
    story: [
      'The Intercultural Bridge Group brings people in Kigali together across cultures. Its website had two jobs: tell the group’s story, and help raise money for its work.',
      'The public side carries the programmes, stories and community. Behind it is an auction room where people bid on artworks from their phones and follow the live finale as it happens.',
    ],
    built: ['Programme, story and community pages', 'An art auction you bid in from your phone', 'A live finale that updates as the bids come in', 'Donations', 'Designed for the phone first'],
    note: 'IBG brings cultures together, so its website had to feel open to everyone: clear on a phone, warm in tone, and simple enough that anyone can place a bid in the auction room.',
    featured: true,
  },
  {
    id: 'sda',
    title: 'Sustainable Diaspora Africa',
    tags: 'Community platform • Network • Events',
    year: '2026',
    blurb:
      'The home of SDA: a network of mentors, coaches and entrepreneurs from Africa and the diaspora, each checked by SDA, found by name, skill or country, with events in Kigali, Paris and London.',
    link: 'https://sustainablediasporafrica.com',
    ...media('sda'),
    story: [
      'Sustainable Diaspora Africa began in 2021 as people giving back, and has supported more than 300 families since. In 2026 it became a community platform for Africans at home and abroad, in Kigali, Paris and London.',
      'The site is built around one search box. Type a name, a skill or a country and you find the people behind real work: mentors, coaches and entrepreneurs, each checked by SDA before they appear.',
      'Around the network sit the things that keep a community moving: Impact Day and the other events, workshops, a photo gallery, programmes, learning and opportunities, and a Pioneer membership for its first thousand members.',
    ],
    built: [
      'A network of checked people you can search by name, skill or country',
      'Profiles for mentors, coaches and entrepreneurs',
      'Pioneer membership, sign-up and sign-in',
      'Events, workshops and a photo gallery',
      'Programmes, learning, opportunities and partners',
      'Designed for the phone first',
    ],
    note: 'SDA exists so the diaspora can find each other. That is why the first thing on the page is a search box: before anything else, you should be able to find a person.',
    featured: true,
  },
  {
    id: 'noirly',
    title: 'NOIRLY',
    tags: '3D product site • Concept • Scroll story',
    year: '2026',
    blurb:
      'An eau de parfum nobody has smelled, bottled in a browser: a 3D glass bottle that opens as you scroll, its notes, a screen you wipe clean, and a bench of the things it would smell of.',
    link: 'https://noirly.vercel.app',
    ...media('noirly'),
    story: [
      'NOIRLY is an eau de parfum that does not exist. I imagined it, modelled it and built it in Kigali, down to the last facet of the glass: heavy glass, a base as thick as your thumb, fifty millilitres of yellow juice.',
      'As you scroll, the cap lifts off and the bottle turns to show its measurements, then stands in for the I in its own name. The notes come next: black tea up top, geranium at the heart, dry grass that stays.',
      'A website cannot be smelled, so this one sprays your screen instead and lets you wipe it clean. It ends with six portraits of a bottle that was never made, and a bench of the leaves, stones and woods it would smell of, each one modelled and lit for the page.',
    ],
    built: [
      'A glass bottle modelled in 3D, down to the last facet',
      'A cap that lifts and a bottle that turns as you scroll',
      'The notes, told in three lines',
      'A spray you wipe off your screen',
      'Six portraits of a bottle that was never made',
      'A bench of ingredients that rise when you point at them',
    ],
    note: 'I wanted to see how far a browser can go with a product nobody can touch. Glass, light and a little humour, for a bottle that was never made.',
    featured: true,
  },
  {
    id: 'iyawe',
    title: 'Iyawe Art Collection',
    tags: 'Live shop • UI design • Artists • Commissions',
    year: '2026',
    blurb:
      'A live marketplace for Rwandan and African makers at iyawe.art: paintings, crafts and fashion, the artist behind every piece, commissions and worldwide shipping. I designed the interface.',
    link: 'https://www.iyawe.art',
    ...media('iyawe'),
    story: [
      'Iyawe Art Collection is a real shop, trading at iyawe.art. It brings paintings, sculpture, baskets, bags, fashion and home décor by Rwandan and African makers into one place, and ships them to buyers around the world.',
      'My part was the UI design: how every page looks and how a visitor moves through it. From the first screen to the categories, the worldwide-shipping globe, the commission steps and the artist pages, the design is mine. The back end that runs the shop was built by others.',
      'The aim was a shop that feels like a gallery. Large pictures, calm space, one warm orange for every action, and the maker always one tap away from the piece.',
    ],
    built: ['The UI design of the whole shop', 'A category grid you browse at a glance', 'A worldwide-shipping story told on a turning globe', 'A three-step commission journey', 'Artist pages that put the maker first', 'Designed for the phone first'],
    note: 'A shop for makers should feel like a gallery, not a warehouse. My job was to give every piece room to breathe and keep its artist one tap away.',
  },
  {
    id: 'clothing',
    title: 'Clothing brand',
    tags: 'E-commerce • Virtual fitting room',
    year: '2026',
    blurb: 'A storefront for a Kigali fashion label: collections, prices in RWF, a cart, and a fitting room that shows a piece on you through your camera.',
    link: '',
    ...media('clothing'),
    story: [
      'A storefront for a fashion label in Kigali.',
      'The collections are shown with prices in Rwandan francs and a cart. The fitting room uses the phone’s camera to show a piece on the shopper before they buy it.',
    ],
    built: ['Collections and product pages', 'Prices in RWF', 'A cart', 'A virtual fitting room through the camera'],
    note: 'Buying clothes on a phone is a guess. The fitting room was my way of taking some of the guessing out.',
  },
  {
    id: 'ituze',
    title: 'Ituze Residence',
    tags: 'Real estate • Scroll story',
    year: '2026',
    blurb: 'Thirty-eight homes above Lake Kivu, sold through a single day on the hill: first light to night swim, drawn in as you scroll.',
    link: 'https://residence-eta.vercel.app',
    ...media('ituze'),
    story: [
      'Ituze Residence is thirty-eight homes on a hill above Lake Kivu.',
      'Instead of a list of features, the site tells one day on the hill, from first light to a night swim, and draws each scene in as you scroll. A buyer feels the place before reading the details.',
    ],
    built: ['A scroll story from sunrise to night', 'Scenes that build as you scroll', 'One page made to sell one place', 'Designed for the phone first'],
    note: 'People don’t buy a home from a list of features. So instead of a list, I tried to sell a day on the hill.',
  },
  {
    id: 'burger',
    title: 'NOIRGRID Burgers',
    tags: '3D product site • Blender',
    year: '2026',
    blurb: 'A burger modelled in 3D that comes apart layer by layer as you scroll, each one with its own story and numbers.',
    link: 'https://noirgrid-burger.vercel.app',
    ...media('burger'),
    story: [
      'A product site where the product is the show.',
      'The burger is modelled in 3D in Blender. As you scroll it comes apart layer by layer, and each layer gets its own story and numbers.',
    ],
    built: ['A 3D burger modelled in Blender', 'Layers that come apart as you scroll', 'A story and numbers for every layer'],
    note: 'When the product is the show, the site should be too. Taking the burger apart layer by layer was the most direct way to show what is inside.',
  },
  {
    id: 'noirgrid3d',
    title: 'Noirgrid 3D',
    tags: 'Studio site • 3D • Motion',
    year: '2026',
    blurb: 'A portrait rebuilt from hundreds of panels. Scroll and the head comes apart, and every part of it is a project.',
    link: 'https://noirgrid3d.vercel.app',
    ...media('noirgrid3d'),
    story: [
      'A Noirgrid studio site, made to show what 3D can do in a browser.',
      'A portrait is rebuilt from hundreds of panels. Scroll and the head comes apart, and every part of it is a project.',
    ],
    built: ['A portrait made of hundreds of 3D panels', 'Motion driven by the scroll', 'Every part of the head leads to a project'],
    note: 'A studio site that is also a playground: every part of the head is a project, so exploring it is the portfolio.',
  },
  {
    id: 'rwanda',
    title: 'Rwanda, painted',
    tags: 'Interactive story • Illustration',
    year: '2026',
    blurb: 'The land of a thousand hills as a painting you scroll through, from the first sunrise into the valley.',
    link: 'https://noirgrid-rwanda.vercel.app',
    ...media('rwanda'),
    story: [
      'Rwanda, the land of a thousand hills, told as a painting you scroll through.',
      'It starts with the first sunrise and moves down into the valley, one painted scene after another.',
    ],
    built: ['Painted scenes', 'A story that moves as you scroll'],
    note: 'My country, as a gallery of paintings. I wanted someone who has never been here to scroll through it and want to come.',
    // the recording opens on a nearly blank title card: show a painted frame first instead
    image: '/work/rwanda-c.webp',
    share: '/work/rwanda-c.jpg',
  },
];

/**
 * The kinds of website on offer. These are the choices in the booking form, and `short`
 * is what is printed on the round stickers (keep it to one or two short words).
 * `examples` are project ids from the list above (or 'auction', the IBG auction room).
 */
export const services = [
  { id: 'business', short: 'Business site', title: 'Business website', body: 'The pages an organisation needs to be found, trusted and contacted.', examples: ['ibg', 'sda'] },
  { id: 'shop', short: 'Online shop', title: 'Online shop', body: 'Catalogue, cart, Mobile Money and card payments, orders you can manage.', examples: ['clothing', 'iyawe'] },
  { id: 'platform', short: 'Web app', title: 'Web app or platform', body: 'Accounts, dashboards, bookings, live data. Built around how you work.', examples: ['sda', 'auction'] },
  { id: 'portfolio', short: 'Portfolio', title: 'Portfolio', body: 'For artists, studios and professionals whose work should do the talking.', examples: ['noirgrid3d'] },
  { id: 'landing', short: 'Landing page', title: 'Landing page', body: 'One page, one goal: a launch, a property, an event, a product.', examples: ['noirly', 'ituze'] },
  { id: 'interactive', short: '3D site', title: '3D or interactive site', body: 'Scroll stories and 3D, for brands that want to be remembered.', examples: ['burger', 'rwanda'] },
];

/** Extra reference pictures that are not tiles of their own. */
export const extras: Record<string, { title: string; thumb: string }> = {
  auction: { title: 'IBG auction room', thumb: '/work/auction-s.webp' },
};

export const budgets = ['Under 500k RWF', '500k – 1.5M RWF', '1.5M – 4M RWF', 'Above 4M RWF', 'Not sure yet'];

/**
 * Questions and answers, shown near the end of the home page. Edit freely: the page is
 * rebuilt from this list (by tools/pages.mjs, which runs before every build).
 */
export const faq: Array<{ q: string; a: string }> = [
  {
    q: 'How much does a website cost?',
    a: 'It depends on what the site has to do: one page costs less than an online shop or a platform. Pick a budget in the booking form, from under 500k RWF to above 4M RWF, and I will tell you what fits it before anything starts.',
  },
  {
    q: 'How long does it take?',
    a: 'You get a date with the plan, before any work starts. A landing page is the quickest. Shops and platforms take longer, because there is more to build and test.',
  },
  {
    q: 'What do I need to prepare?',
    a: 'Your logo if you have one, the words you want on the site, and photos. Missing some of it? We work it out together.',
  },
  {
    q: 'Can you take care of the domain and hosting?',
    a: 'Yes. I can register your domain and put the site online, or use the domain and hosting you already have.',
  },
  {
    q: 'Will my site work on phones?',
    a: 'Yes. Most of your visitors arrive on a phone, so every site is designed for the phone first, then the laptop.',
  },
  {
    q: 'Will people find my site on Google?',
    a: 'Every site goes live ready for Google: page titles and descriptions, a sitemap, a preview picture for sharing, and the site added to Google Search Console.',
  },
  {
    q: 'Do you work with clients outside Kigali?',
    a: 'Yes. Everything can happen over WhatsApp and video calls, wherever you are.',
  },
  {
    q: 'Can I change things after launch?',
    a: 'Yes. Send the changes on WhatsApp and I make them. If you would like to edit some parts yourself, say so at the start and the site is built that way.',
  },
];

export interface Review {
  /** the client's own words, exactly as they gave them */
  quote: string;
  name: string;
  /** e.g. "Founder, Iyawe Art Collection" */
  role: string;
  /** optional: the id of the project it is about, to link to its page */
  project?: string;
}

/**
 * What clients say. Only real words from real clients, with their permission. While this list
 * is empty the section does not appear on the site at all.
 */
export const reviews: Review[] = [];
