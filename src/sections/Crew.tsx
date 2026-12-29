import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { say, type Line } from "../lib/presenter";
import { pic } from "../ui";
import { posthog } from "../lib/posthog";

const CREW: { id: string; name: string; job: string; tip: string; says: Line; quote: string; color: string }[] = [
  { id: "runner", name: "Runner", job: "A small flying camera, quick and hard to hit. It closes in, winds up and dives at you.", tip: "Dodge the dive.", says: "runner1", quote: "The little ones cost the most.", color: "#d3103f" },
  { id: "technician", name: "Technician", job: "Keeps its distance and repairs everyone else. Taking it out gives you health.", tip: "Always first.", says: "technician2", quote: "That was the only one who knew how anything worked.", color: "#3440ee" },
  { id: "demolition", name: "Demolition", job: "Fires heavy blasts from a distance and takes your cover apart.", tip: "Keep moving. That wall will not last.", says: "demolition2", quote: "Paid to break things. Never expected to be one.", color: "#7d1fe0" },
  { id: "protector", name: "Protector", job: "Walks in behind a shield that stops everything. The shield drops for two seconds out of every seven.", tip: "Go around it, or wait.", says: "protector2", quote: "A protector. Past tense.", color: "#b8074f" },
  { id: "drone", name: "Camera drone", job: "Finds you with its spotlight, holds the light on you, then strikes where you are standing.", tip: "Leave the light in time.", says: "drone2", quote: "We have more cameras than you have bullets.", color: "#1f2bb8" },
];

export function Crew() {
  const [on, setOn] = useState(0), tabs = useRef<HTMLDivElement>(null);
  const r = CREW[on];
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { CREW.forEach((c) => { new Image().src = pic(`cast-${c.id}`, 640, 1250).src; }); o.disconnect(); } }, { rootMargin: "100%" });
    o.observe(tabs.current!);
    return () => o.disconnect();
  }, []);
  const pick = (i: number) => { setOn(i); posthog.capture("robot_selected", { robot_id: CREW[i].id }); say(CREW[i].says, true); };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = (on + step + CREW.length) % CREW.length;
    pick(i);
    (tabs.current!.children[i] as HTMLElement).focus();
  };
  return (
    <section id="crew" className="crew" style={{ "--flood": r.color } as CSSProperties} aria-labelledby="crew-title">
      <h2 id="crew-title">The house has staff</h2>
      <div className="crew-stage" role="tabpanel" id="crew-panel" aria-labelledby={`crew-${r.id}`} tabIndex={0}>
        <p className="crew-name" key={`n${r.id}`} aria-hidden="true" style={{ "--n": r.name.length } as CSSProperties}>{r.name}</p>
        <img key={r.id} className={r.id} {...pic(`cast-${r.id}`, 640, 1250)} sizes="(max-width: 60rem) 90vw, 50vw" alt={`${r.name} robot`} width={1250} height={1500} loading="lazy" />
        <div className="crew-text" key={`t${r.id}`}>
          <p>{r.job} <strong>{r.tip}</strong></p>
          <p className="quote">&ldquo;{r.quote}&rdquo;</p>
        </div>
      </div>
      <div className="crew-tabs" role="tablist" aria-label="Robots" ref={tabs} onKeyDown={keys}>
        {CREW.map((c, i) => (
          <button key={c.id} id={`crew-${c.id}`} type="button" role="tab" aria-selected={i === on} aria-controls="crew-panel" tabIndex={i === on ? 0 : -1} onClick={() => pick(i)}>{c.name}</button>
        ))}
      </div>
    </section>
  );
}
