import { Loader } from "./sections/Loader";
import { Header } from "./components/Header";
import { Cursor } from "./motion/Cursor";
import { ScrollRail } from "./motion/ScrollRail";
import { FlipReveal } from "./sections/FlipReveal";
import { Work } from "./sections/Work";
import { Bands } from "./sections/Bands";
import { Capabilities } from "./sections/Capabilities";
import { About } from "./sections/About";
import { Contact } from "./sections/Contact";
import { Footer } from "./sections/Footer";

export default function App() {
  return (
    <>
      <Loader />
      <Cursor />
      <ScrollRail />
      <Header />
      <main>
        <FlipReveal />
        <Work />
        <Bands />
        <Capabilities />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
