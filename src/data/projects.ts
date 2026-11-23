export type Project = {
  id: string;
  title: string;
  role: string;
  stack: string[];
  status: "live" | "case" | "lab";
  year: string;
  blurb: string;
  /** poster accent: flip = lime poster, else ink */
  flip?: boolean;
  link?: string; // live / hosted URL — Yves fills these in
};

/** Draft list from real projects — titles/links to be refined by Yves. */
export const PROJECTS: Project[] = [
  {
    id: "ibg",
    title: "ibg platform & live auction",
    role: "design · full-stack",
    stack: ["react", "cloudflare", "d1", "payments"],
    status: "live",
    year: "2025–26",
    blurb:
      "a church platform that grew a real-time auction room: live bidding, usd/frw per product, mobile money & bank payments, and an admin that keeps every pledge accounted for.",
  },
  {
    id: "iyawe",
    title: "iyawe art",
    role: "design · development",
    stack: ["react", "motion"],
    status: "case",
    year: "2025",
    blurb:
      "a portfolio for a visual artist — the work carries the page; the site stays quiet and lets the paintings breathe.",
    flip: true,
  },
  {
    id: "luxe",
    title: "luxe hotel",
    role: "design · development",
    stack: ["landing", "motion"],
    status: "case",
    year: "2025",
    blurb:
      "a hotel landing page built around calm: generous space, slow reveals, rooms presented like a menu.",
  },
  {
    id: "oryzo",
    title: "oryzo tire",
    role: "design · development",
    stack: ["brand site"],
    status: "case",
    year: "2025",
    blurb:
      "a tire brand site with an industrial voice — heavy type, hard grids, product first.",
  },
  {
    id: "clothing",
    title: "clothing brand shop",
    role: "design · development",
    stack: ["e-commerce"],
    status: "case",
    year: "2025",
    blurb:
      "a storefront concept for a streetwear label — catalogue, cart and a lookbook that scrolls like a film.",
    flip: true,
  },
  {
    id: "chess",
    title: "chess",
    role: "development",
    stack: ["game", "logic"],
    status: "lab",
    year: "2025",
    blurb:
      "a browser chess game built from scratch — the board, the rules, and the patience to get castling right.",
  },
  {
    id: "palarax",
    title: "palarax",
    role: "design · development",
    stack: ["web"],
    status: "lab",
    year: "2025",
    blurb: "an experiment in layout and motion that became its own thing.",
  },
  {
    id: "vitalo",
    title: "vitalo",
    role: "design · development",
    stack: ["web"],
    status: "lab",
    year: "2025",
    blurb: "a product site exploration — clean surfaces, one loud accent.",
  },
];
