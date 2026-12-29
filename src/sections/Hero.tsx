import { useRef, type PointerEvent } from "react";
import { turn, usePresenter, say } from "../lib/presenter";
import { BuildFacts, Download, file } from "../ui";

export function Hero() {
  const { on } = usePresenter(), said = useRef(false), light = useRef<HTMLDivElement>(null);
  // A follow spot on the curtain. Only a transform changes, so it costs next to nothing and rests when the pointer does.
  const follow = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    light.current!.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
  };

  return (
    <section className="hero" id="top" data-stage onPointerMove={follow} onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("a, button")) say("drone1", !said.current); said.current = true; }}>
      <img className="stage" src={file("img/hero.webp")} alt="" fetchPriority="high" />
      <div ref={light} className="spot" aria-hidden="true" />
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
      {!on && (
        <button type="button" className="heckle" onClick={() => turn(true)}>
          <span>&ldquo;We can see you, contestant.&rdquo;</span>
          <strong>Turn the presenter on</strong>
        </button>
      )}
    </section>
  );
}
