import { useRef, useState } from "react";
import { useCue } from "../lib/presenter";
import { file, pic } from "../ui";
import { posthog } from "../lib/posthog";

const GUNS = [
  { id: "m4a1", name: "Hollis C5", kind: "Assault rifle", text: "Fast, steady fire at any range." },
  { id: "hk416", name: "Lenz 46", kind: "Automatic rifle", text: "Heavier rounds, more climb. Takes a 60-round drum." },
  { id: "mp5a3", name: "Lenz Nine", kind: "Submachine gun", text: "Quick to the shoulder and light on recoil. Best up close." },
  { id: "mosin", name: "Zimin 94", kind: "Bolt-action rifle", text: "One heavy round at a time. Fit the 6x scope for long range." },
  { id: "spas12", name: "Galvani 12", kind: "Pump shotgun", text: "Clears a room up close. Loads one shell at a time." },
];
const TRICKS = [
  ["dash", "Dash", "Four and a half meters, any direction."],
  ["shockwave", "Shockwave", "Throws back everything around you."],
  ["patch", "Patch Kit", "35 health, on the spot."],
  ["encore", "Encore", "Blocks all damage for three seconds."],
  ["gift", "Parting Gift", "The next robot you wreck explodes. Win a jackpot to unlock it."],
];

export function Gear() {
  const ref = useRef<HTMLElement>(null), [on, setOn] = useState(0), gun = GUNS[on];
  useCue(ref, "idle2");
  return (
    <section id="gear" ref={ref} className="gear" aria-labelledby="gear-title">
      <div className="gear-head">
        <h2 id="gear-title">Two guns and one trick</h2>
        <p>That is all you carry in. Pick them before the show, then change barrels, magazines, grips, sights and finishes in the Workshop.</p>
      </div>
      <div className="guns">
        <ul>
          {GUNS.map((g, i) => (
            <li key={g.id}><button type="button" aria-pressed={i === on} onClick={() => { setOn(i); posthog.capture("gun_selected", { gun_id: g.id }); }} onFocus={() => setOn(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") setOn(i); }}>{g.name}</button></li>
          ))}
        </ul>
        <div className="gun" aria-live="polite">
          <img key={gun.id} {...pic(`gun-${gun.id}`, 900, 2000)} sizes="(max-width: 60rem) 100vw, 66vw" alt="" width={2000} height={1000} loading="lazy" />
          <p key={`t${gun.id}`}><strong>{gun.kind}.</strong> {gun.text}</p>
        </div>
      </div>
      <ul className="tricks">
        {TRICKS.map(([id, name, text]) => (
          <li key={id}><img src={file(`img/ability-${id}.webp`)} alt="" width={240} height={240} loading="lazy" /><div><h3>{name}</h3><p>{text}</p></div></li>
        ))}
      </ul>
    </section>
  );
}
