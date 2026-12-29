import { useRef } from "react";
import { calm, gsap, useGSAP } from "../lib/gsap";
import { useCue } from "../lib/presenter";
import { pic } from "../ui";

const SHOTS = ["air-dark", "air-half", "air-full"];
const LINES = ["Twelve thousand people are sitting in the dark.", "They came to watch a neighborhood fall down.", "You live here now."];

export function Arena() {
  const ref = useRef<HTMLElement>(null);
  useCue(ref, "idle4");
  useGSAP(() => {
    if (calm) return;
    const shots = gsap.utils.toArray<HTMLElement>(".arena img", ref.current), lines = gsap.utils.toArray<HTMLElement>(".arena-line", ref.current);
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".arena", start: "top top", end: "+=280%", pin: true, scrub: 0.5, anticipatePin: 1 } });
    tl.fromTo(shots, { scale: 1.16 }, { scale: 1, duration: 3.4, ease: "power1.out" }, 0);
    // Studio lamps strike rather than fade: most of the light arrives at once, after a stutter.
    [1, 2].forEach((i) => {
      tl.to(shots[i], { keyframes: [{ opacity: 0.5, duration: 0.03 }, { opacity: 0.12, duration: 0.05 }, { opacity: 0.75, duration: 0.03 }, { opacity: 0.4, duration: 0.04 }, { opacity: 1, duration: 0.12 }] }, i);
      tl.to(lines[i - 1], { opacity: 0, yPercent: -30, duration: 0.12 }, i - 0.2);
      tl.fromTo(lines[i], { opacity: 0, yPercent: 30 }, { opacity: 1, yPercent: 0, duration: 0.14 }, i + 0.04);
    });
    tl.fromTo(".arena-more", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3 }, 2.45).to({}, { duration: 0.65 });
  }, { scope: ref });

  return (
    <section id="arena" ref={ref} aria-label="The arena">
      <div className={`arena ${calm ? "calm" : ""}`}>
        {SHOTS.map((s, i) => <img key={s} {...pic(s, 1280, 2560)} sizes="max(100vw, 178vh)" alt={i === 2 ? "Lucky Acres from the lighting rig: palm-lined streets, bungalows, a pool and a water tower inside a television studio" : ""} width={2560} height={1440} loading={i ? "lazy" : "eager"} />)}
        <div className="arena-text">
          <h2 className="arena-lines">{LINES.map((l) => <span key={l} className="arena-line">{l} </span>)}</h2>
          <p className="arena-more">This is Lucky Acres, a whole neighborhood built inside a television studio. Every lawn is plastic. Nobody has ever lived in the houses. The robots that work here have one job tonight, and it is you.</p>
        </div>
      </div>
    </section>
  );
}
