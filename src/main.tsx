import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import "./lib/posthog";
import { ScrollTrigger } from "./lib/gsap";
import { useHeckler } from "./lib/presenter";
import { Hero } from "./sections/Hero";
import { Arena } from "./sections/Arena";
import { Wreck } from "./sections/Wreck";
import { Crew } from "./sections/Crew";
import { Sides } from "./sections/Sides";
import { Gear } from "./sections/Gear";
import { Prizes } from "./sections/Prizes";
import { News } from "./sections/News";
import { Enter } from "./sections/Enter";
import { Captions, Footer, Header } from "./ui";

function Page() {
  useHeckler();
  useEffect(() => {
    // The pinned scenes change the height of the page, so a link from another page jumps after they are measured.
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh();
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    });
  }, []);
  return (
    <>
      <a className="skip" href="#arena">Skip to the page</a>
      <Header home />
      <main><Hero /><Arena /><Wreck /><Crew /><Sides /><Gear /><Prizes /><News /><Enter /></main>
      <Footer />
      <Captions />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<StrictMode><Page /></StrictMode>);
