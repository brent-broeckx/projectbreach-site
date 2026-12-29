import { useState } from "react";
import { Download } from "../ui";
import { posthog } from "../lib/posthog";

/** The real prizes of the three commercial breaks, in the order the game offers them. */
const BREAKS = [
  [["Hot Load", "18% more damage"], ["Quick Change", "20% faster reload"], ["Second Wind", "25 more health"]],
  [["Fast Hands", "18% less time between shots"], ["Short Fuse", "Ability back 30% sooner"], ["Hard Shell", "Heal 40, and 20 more health"]],
  [["Double Down", "25% more damage"], ["Overtime", "25% shorter reload"], ["Encore", "Heal 40, then six seconds of shield"]],
];
const NTH = ["First", "Second", "Last"];

export function Prizes() {
  const [kept, setKept] = useState<number[]>([]), n = kept.length, names = kept.map((k, i) => BREAKS[i][k][0]);
  return (
    <section className="prizes" aria-labelledby="prizes-title">
      <h2 id="prizes-title">We&rsquo;ll be right back</h2>
      <p className="prizes-lead">The show stops for commercials three times. Each time you get three prizes and keep one. Go on, practice.</p>
      <div className="prizes-table" aria-live="polite">
        {n < 3 ? (
          <>
            <p className="prizes-step">{NTH[n]} break. Keep one.</p>
            <div className="cards" key={n}>
              {BREAKS[n].map(([name, text], i) => <button key={name} type="button" onClick={() => { posthog.capture("prize_picked", { break_number: n + 1, prize_name: name }); setKept([...kept, i]); }}><strong>{name}</strong><span>{text}</span></button>)}
            </div>
          </>
        ) : (
          <div className="prizes-end">
            <p>{names[0]}, {names[1]} and {names[2]}.</p>
            <div className="actions"><Download>Now do it with robots</Download><button type="button" className="button ghost" onClick={() => { posthog.capture("prizes_restarted"); setKept([]); }}>Pick again</button></div>
          </div>
        )}
      </div>
    </section>
  );
}
