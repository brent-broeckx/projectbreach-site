import { useRef } from "react";
import { say, useCue } from "../lib/presenter";
import { pic } from "../ui";

const SIDES = [
  { id: "row", at: "West", name: "Model Row", text: "Chase the prize wagon, defend the show home, then survive the garden party. You are the refreshments.", says: "home2", alt: "Model Row at night: show homes with lit windows along a street" },
  { id: "pool", at: "East", name: "The Pool Club", text: "Hold the cabana, then the high board, then the pump room. No running, no diving, no survivors.", says: "pool3", alt: "The Pool Club at night: a lit swimming pool with a diving tower" },
] as const;

export function Sides() {
  const ref = useRef<HTMLElement>(null);
  useCue(ref, "star3");
  return (
    <section ref={ref} className="sides" aria-labelledby="sides-title">
      <h2 id="sides-title">West or east? <span>Both are terrible.</span></h2>
      <div>
        {SIDES.map((s) => (
          <article key={s.id} className={s.id} onClick={() => say(s.says, true)}>
            <img {...pic(s.id, 1280, 2560)} sizes="(max-width: 60rem) 178vw, 90vw" alt={s.alt} width={2560} height={1440} loading="lazy" />
            <div>
              <h3>{s.name}</h3>
              <p><strong>{s.at}.</strong> {s.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
