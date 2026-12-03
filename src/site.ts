/**
 * Everything you will want to change lives in this one file:
 * contact details, the project list, and the kinds of website offered.
 */

export const site = {
  name: 'Noirgrid',
  city: 'Kigali, Rwanda',
  /** where this site lives (also in the structured data at the top of index.html) */
  url: 'https://noirgrid.vercel.app',
  /** the short line in the middle of the header, e.g. 'Booking January' */
  status: 'Open for new projects',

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
   * The Google Business Profile ('noirgrid', Software company). `profile` opens it on Google Maps;
   * `review` opens Google's "write a review" box for it. Leave either '' to hide its links.
   */
  google: {
    profile: 'https://maps.google.com/?cid=2724946916028495806',
    // Google's own review link for this profile's Place ID (visitors sign in to Google, then the review box opens)
    review: 'https://search.google.com/local/writereview?placeid=ChIJ5RPnT5WHUUMRvresYcj00CU',
    category: 'Software company',
    hours: 'Open 24 hours',
  },

  socials: [
    { label: 'Instagram', href: 'https://www.instagram.com/noirgrid.rw/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@noirgrid' },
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
  /** small version of the still, used in the "recent work" row and hover previews */
  thumb: string;
  /** looping screen recording in /public/work. '' = still picture only */
  video: string;
  /** placeholder colour, only used while there is no image */
  tone: 'white' | 'mist' | 'lime';
}

const media = (id: string) => ({ image: `/work/${id}.jpg`, thumb: `/work/${id}-s.jpg`, video: `/work/${id}.mp4` });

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
    tone: 'lime',
  },
  {
    id: 'iyawe',
    title: 'Iyawe Art Collection',
    tags: 'Online shop • Artists • Commissions',
    year: '2026',
    blurb: 'A marketplace for Rwandan and African makers: browse by category, meet the artist behind each piece, commission your own, shipped worldwide.',
    link: 'https://iyawe-demo.vercel.app',
    ...media('iyawe'),
    tone: 'white',
  },
  {
    id: 'clothing',
    title: 'Clothing brand',
    tags: 'E-commerce • Virtual fitting room',
    year: '2026',
    blurb: 'A storefront for a Kigali fashion label: collections, prices in RWF, a cart, and a fitting room that shows a piece on you through your camera.',
    link: '',
    ...media('clothing'),
    tone: 'mist',
  },
  {
    id: 'ituze',
    title: 'Ituze Residence',
    tags: 'Real estate • Scroll story',
    year: '2026',
    blurb: 'Thirty-eight homes above Lake Kivu, sold through a single day on the hill: first light to night swim, drawn in as you scroll.',
    link: 'https://residence-eta.vercel.app',
    ...media('ituze'),
    tone: 'white',
  },
  {
    id: 'burger',
    title: 'NOIRGRID Burgers',
    tags: '3D product site • Blender',
    year: '2026',
    blurb: 'A burger modelled in 3D that comes apart layer by layer as you scroll, each one with its own story and numbers.',
    link: 'https://noirgrid-burger.vercel.app',
    ...media('burger'),
    tone: 'lime',
  },
  {
    id: 'noirgrid3d',
    title: 'Noirgrid 3D',
    tags: 'Studio site • 3D • Motion',
    year: '2026',
    blurb: 'A portrait rebuilt from hundreds of panels. Scroll and the head comes apart, and every part of it is a project.',
    link: 'https://noirgrid3d.vercel.app',
    ...media('noirgrid3d'),
    tone: 'mist',
  },
  {
    id: 'rwanda',
    title: 'Rwanda, painted',
    tags: 'Interactive story • Illustration',
    year: '2026',
    blurb: 'The land of a thousand hills as a painting you scroll through, from the first sunrise into the valley.',
    link: 'https://noirgrid-rwanda.vercel.app',
    ...media('rwanda'),
    tone: 'white',
  },
];

/**
 * The kinds of website on offer. These are also the choices in the request form.
 * `examples` are project ids from the list above (or 'auction', the IBG auction room):
 * they are named on the row and shown when it is hovered.
 */
export const services = [
  { id: 'business', title: 'Business website', body: 'The pages an organisation needs to be found, trusted and contacted.', examples: ['ibg'] },
  { id: 'shop', title: 'Online shop', body: 'Catalogue, cart, Mobile Money and card payments, orders you can manage.', examples: ['clothing', 'iyawe'] },
  { id: 'platform', title: 'Web app or platform', body: 'Accounts, dashboards, bookings, live data. Built around how you work.', examples: ['auction'] },
  { id: 'portfolio', title: 'Portfolio', body: 'For artists, studios and professionals whose work should do the talking.', examples: ['noirgrid3d'] },
  { id: 'landing', title: 'Landing page', body: 'One page, one goal: a launch, a property, an event, a product.', examples: ['ituze'] },
  { id: 'interactive', title: '3D or interactive site', body: 'Like this one. For brands that want to be remembered.', examples: ['burger', 'rwanda'] },
];

/** Extra reference pictures that are not tiles of their own. */
export const extras: Record<string, { title: string; thumb: string }> = {
  auction: { title: 'IBG auction room', thumb: '/work/auction-s.jpg' },
};

export const budgets = ['Under 500k RWF', '500k – 1.5M RWF', '1.5M – 4M RWF', 'Above 4M RWF', 'Not sure yet'];
