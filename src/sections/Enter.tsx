import { useRef } from "react";
import { useCue } from "../lib/presenter";
import { BuildFacts, Download, pic } from "../ui";

export function Enter() {
  const ref = useRef<HTMLElement>(null);
  useCue(ref, "idle6");
  return (
    <section ref={ref} id="download" className="enter" aria-labelledby="enter-title">
      <img {...pic("street", 1280, 2560)} sizes="max(100vw, 178vh)" alt="" width={2560} height={1440} loading="lazy" />
      <div>
        <h2 id="enter-title">Your street <br />is ready</h2>
        <Download>Download the game</Download>
        <BuildFacts />
        <p className="enter-how">Unzip it anywhere and run pleaseremainalive.exe. There is nothing to install, and there is no exit.</p>
      </div>
    </section>
  );
}
