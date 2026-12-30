import { useEffect, useState, type ReactNode } from "react";
import game from "virtual:game";
import { LINES, say, turn, usePresenter } from "./lib/presenter";
import { day } from "./lib/changelog";
import { posthog, siteLog } from "./lib/posthog";

// Old links and bookmarks still say .html. Keep that out of the address bar.
if (/\.html$/.test(location.pathname)) history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search + location.hash);

const base = import.meta.env.BASE_URL;
export const file = (path: string) => base + path;
/** Every picture comes in two widths. */
export const pic = (name: string, small: number, large: number) => ({ src: `${base}img/${name}.webp`, srcSet: `${base}img/${name}-s.webp ${small}w, ${base}img/${name}.webp ${large}w` });

const size = (bytes: number) => (bytes > 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`);
export const build = game && { ...game, size: size(game.bytes), day: game.date && day(new Date(game.date)) };

export function Download({ children, small }: { children?: ReactNode; small?: boolean }) {
  if (!build) return <span className={`button off ${small ? "small" : ""}`}>{small ? "Coming soon" : "Download coming soon"}</span>;
  return <a className={`button ${small ? "small" : ""}`} href={build.url} download={build.file || true} onClick={() => { posthog.capture("game_download_clicked", { button_size: small ? "small" : "large", size_label: build.size }); siteLog.info("game download started", { button_size: small ? "small" : "large", size_label: build.size }); say("open4", true); }}>{children ?? "Download"}</a>;
}
export const BuildFacts = () => (build ? <p className="facts">Windows, {build.size} zip{build.day && `, ${build.day}`}</p> : <p className="facts">The next Windows build is being packed.</p>);

export function Header({ home }: { home?: boolean }) {
  const { on } = usePresenter();
  const [at, setAt] = useState(home ? "first" : "solid");
  useEffect(() => {
    if (!home) return;
    // The studio shot is dark behind the links. Everything after it needs a solid bar.
    const look = () => setAt(scrollY < innerHeight * 0.75 ? "first" : document.querySelector(".blue")!.getBoundingClientRect().top > 70 ? "" : "solid");
    look();
    addEventListener("scroll", look, { passive: true });
    return () => removeEventListener("scroll", look);
  }, [home]);
  const to = home ? "" : "./";
  return (
    <header className={`bar ${at}`}>
      <a className="mark" href={home ? "#top" : "./"}>Please Remain Alive</a>
      <nav aria-label="Main">
        <a href={`${to}#arena`}>The arena</a>
        <a href={`${to}#crew`}>The robots</a>
        <a href={`${to}#gear`}>Your gear</a>
        <a href="./changelog" aria-current={home ? undefined : "page"}>What&rsquo;s new</a>
      </nav>
      {home && (
        <button type="button" className="sound" aria-pressed={on} onClick={() => { posthog.capture("presenter_sound_toggled", { enabled: !on }); turn(!on); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />{on ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="m16.5 9.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg>
          <span>{on ? "Mute presenter" : "Hear presenter"}</span>
        </button>
      )}
      <Download small />
    </header>
  );
}

/** Subtitles for the presenter. */
export function Captions() {
  const { line } = usePresenter();
  return <p className={`captions ${line ? "on" : ""}`} aria-hidden={!line}><span>{line && LINES[line]}</span></p>;
}

export function Footer() {
  return (
    <footer className="foot">
      <p>Please Remain Alive is a single-player game in development. The pictures on this page are renders of the game&rsquo;s own models. Things will still change.</p>
      <p><a href="./changelog">Changelog</a><a href="#top">Back to the top</a></p>
    </footer>
  );
}
