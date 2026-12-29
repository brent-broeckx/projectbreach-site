import { useRef } from "react";
import { calm, gsap, ScrollTrigger, useGSAP } from "../lib/gsap";
import { say } from "../lib/presenter";
import { file } from "../ui";

const FRAMES = 48, HIT = 9;
const RULES = [
  ["Break the set", "Walls, windows, fences and kitchens come apart under fire. So does whatever you were hiding behind."],
  ["Don’t stop", "Keep breaking things without a pause and the crowd raises the cash. Every third one in a run gives you a little health back."],
  ["Expect company", "There is always another robot coming through the front door."],
];
/** The same scatter every visit: a cheap random number from a letter's place. */
const luck = (n: number) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s) - 0.5; };

export function Wreck() {
  const ref = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useGSAP(() => {
    const c = canvas.current!, g = c.getContext("2d")!, small = innerWidth < 760, size = small ? 720 : 1280;
    c.width = c.height = size;
    const film: HTMLImageElement[] = [], at = { f: calm ? 22 : 0 };
    let shown = -1;
    const draw = () => {
      const want = Math.round(at.f);
      // While the film loads, the nearest earlier frame stands in.
      let f = want;
      while (f > 0 && !(film[f]?.complete && film[f].naturalWidth)) f--;
      if (f === shown || !film[f]?.naturalWidth) return;
      shown = f;
      g.clearRect(0, 0, size, size);
      g.drawImage(film[f], 0, 0, size, size);
    };
    const load = (i: number) => { const im = new Image(); im.onload = () => { shown = -1; draw(); }; im.src = file(`img/wreck/${small ? "s" : "l"}${String(i).padStart(2, "0")}.webp`); film[i] = im; };
    ScrollTrigger.create({ trigger: ref.current, start: "top bottom+=150%", once: true, onEnter: () => { if (calm) load(22); else for (let i = 0; i < FRAMES; i++) load(i); } });
    if (calm) return;

    let hit = false;
    const letters = gsap.utils.toArray<HTMLElement>(".wreck-word i", ref.current);
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".wreck", start: "top top", end: "+=220%", pin: true, scrub: 0.35, anticipatePin: 1 }, onUpdate: () => { const now = at.f > HIT; if (now && !hit) say("wreck1"); hit = now; } });
    tl.fromTo(c, { scale: 0.92 }, { scale: 1.12, duration: 3 }, 0);
    tl.to(at, { f: HIT, duration: 0.7, onUpdate: draw }, 0).to(at, { f: FRAMES - 1, duration: 2.1, ease: "power1.out", onUpdate: draw }, 0.7);
    letters.forEach((l, i) => tl.to(l, { x: () => luck(i) * innerWidth * 0.9, y: () => (luck(i + 40) - 0.15) * innerHeight * 1.3, rotation: luck(i + 80) * 260, duration: 2.1, ease: "power2.out" }, 0.76));
    tl.to([c, ".wreck-word"], { opacity: 0.22, duration: 0.3 }, 1.72);
    tl.fromTo(".wreck-after", { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power3.in" }, 1.7).to({}, { duration: 0.3 });
  }, { scope: ref });

  const word = (text: string) => <span>{[...text].map((l, i) => <i key={i}>{l}</i>)}</span>;
  return (
    <section ref={ref} className="blue" aria-label="Everything breaks">
      <div className={`wreck ${calm ? "calm" : ""}`}>
        <h2 className="hidden">Everything breaks. Including the staff.</h2>
        <div className="wreck-word" aria-hidden="true">{word("Everything")}{word("breaks")}</div>
        <canvas ref={canvas} aria-hidden="true" />
        <p className="wreck-after" aria-hidden="true">Including <br />the staff</p>
      </div>
      <dl className="rules">
        {RULES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
      </dl>
    </section>
  );
}
