import { Loader } from "./sections/Loader";
import { Cursor } from "./motion/Cursor";
import { SplitShell } from "./app/SplitShell";

export default function App() {
  return (
    <>
      <Loader />
      <Cursor />
      <SplitShell />
    </>
  );
}
