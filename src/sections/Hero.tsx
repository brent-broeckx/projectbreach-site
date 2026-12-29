import { useEffect, useRef, useState } from "react";
import { calm } from "../lib/gsap";
import { turn, usePresenter, say } from "../lib/presenter";
import { BuildFacts, Download, file } from "../ui";

export function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [look, setLook] = useState<"wait" | "live" | "still">("wait");
  const { on } = usePresenter(), said = useRef(false);

  useEffect(() => {
    let stop: (() => void) | undefined, gone = false;
    import("../scene/swarm")
      .then((m) => m.swarm(canvas.current!, calm, () => setLook("live")))
      .then((s) => (gone ? s() : (stop = s)))
      .catch(() => setLook("still"));
    return () => { gone = true; stop?.(); };
  }, []);

  return (
    <section className={`hero ${look}`} id="top" data-stage onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("a, button")) say("drone1", !said.current); said.current = true; }}>
      {look === "still" ? <img className="stage" src={file("img/hero.webp")} alt="" /> : <canvas ref={canvas} className="stage" aria-hidden="true" />}
      <h1 className="hidden">Project Breach</h1>
      <div className="pitch">
        <p className="picked">You didn&rsquo;t audition. <br />You were picked.</p>
        <div>
          <p className="lead">A single-player first-person shooter set inside a live game show. Tonight you are the contestant.</p>
          <div className="actions">
            <Download>Download the game</Download>
            <a className="button ghost" href="./changelog.html">See what&rsquo;s new</a>
          </div>
          <BuildFacts />
        </div>
      </div>
      {!on && look !== "wait" && (
        <button type="button" className="heckle" onClick={() => turn(true)}>
          <span>&ldquo;We can see you, contestant.&rdquo;</span>
          <strong>Turn the presenter on</strong>
        </button>
      )}
    </section>
  );
}
