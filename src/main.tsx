import { createRoot } from "react-dom/client";
import "./styles/global.css";
import App from "./App.tsx";
import { initSmoothScroll, getLenis, ScrollTrigger, gsap } from "./lib/motion";

// smooth scroll (mobile panes; desktop is one fixed screen)
initSmoothScroll();

window.addEventListener("load", () => ScrollTrigger.refresh());

// debugging handles (harmless in prod)
Object.assign(window, { __lenis: getLenis(), __st: ScrollTrigger, __gsap: gsap });

// no StrictMode: its double effect-mount corrupts gsap transform caches and
// double-runs canvas/loader setups in this animation-heavy app
createRoot(document.getElementById("root")!).render(<App />);
