import { useEffect, useSyncExternalStore, type RefObject } from "react";

/** The presenter of the show. He is silent until the visitor turns him on, then he has opinions. */
export const LINES = {
  hide1: "We can see you, contestant. That's rather the point of cameras.",
  hide2: "Twelve thousand people are watching you do nothing.",
  drone1: "That was a camera, contestant. You just shot your best angle.",
  again2: "Back already? We hadn't finished mopping.",
  back1: "And we're back! Nobody came to rescue you.",
  idle4: "Lovely houses. Nobody has ever lived in one. Not for long.",
  wreck1: "That was a rental.",
  clear3: "That set is finished. So is the budget.",
  runner1: "The little ones cost the most.",
  technician2: "That was the only one who knew how anything worked.",
  demolition2: "Paid to break things. Never expected to be one.",
  protector2: "A protector. Past tense.",
  drone2: "We've lost a camera. We have more cameras than you have bullets.",
  star3: "There goes the star. Now, west or east? Both are terrible.",
  home2: "Make yourself at home. They're coming through the front door.",
  pool3: "Pool rules, contestant. No running, no diving, no survivors.",
  idle2: "If you see anything you like, remember, you can't afford it.",
  clear1: "Set cleared! We'll have it rebuilt by morning.",
  open4: "Lights are up. Doors are locked. Off you go.",
  idle6: "There's no exit, by the way. I'd hate for you to waste time looking.",
} as const;
export type Line = keyof typeof LINES;

type State = { on: boolean; line: Line | null };
let state: State = { on: false, line: null };
const heard = new Set<Line>(), watchers = new Set<() => void>();
let voice: HTMLAudioElement | null = null;
const set = (next: Partial<State>) => { state = { ...state, ...next }; watchers.forEach((w) => w()); };

/** Small remarks are made once and never over another line. "now" lines answer something the visitor did. */
export function say(line: Line, now = false) {
  if (!state.on || (!now && (heard.has(line) || state.line))) return;
  heard.add(line);
  voice?.pause();
  const v = (voice = new Audio(`${import.meta.env.BASE_URL}voice/${line}.mp3`));
  v.volume = 0.8;
  const end = () => { if (voice === v) { voice = null; set({ line: null }); } };
  v.onended = v.onerror = end;
  set({ line });
  v.play().catch(end);
}
export function turn(on: boolean) {
  if (!on) { voice?.pause(); voice = null; }
  set({ on, line: null });
  if (on) say("hide1", true);
}
export const usePresenter = () => useSyncExternalStore((w) => (watchers.add(w), () => watchers.delete(w)), () => state);

/** Says a line when the element fills enough of the screen. */
export function useCue(ref: RefObject<HTMLElement | null>, line: Line) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) say(line); }, { rootMargin: "-45% 0px -45% 0px" });
    o.observe(el);
    return () => o.disconnect();
  }, [ref, line]);
}
/** He notices when nobody moves, when a tab comes back and when the visitor returns to the top. */
export function useHeckler() {
  useEffect(() => {
    let timer = 0, deep = false;
    const wait = () => { clearTimeout(timer); timer = window.setTimeout(() => say("hide2"), 40000); };
    const roll = () => { wait(); if (scrollY > innerHeight * 4) deep = true; if (deep && scrollY < 80) say("again2"); };
    const shown = () => { if (document.hidden) { voice?.pause(); voice = null; set({ line: null }); } else say("back1"); };
    addEventListener("pointermove", wait, { passive: true }); addEventListener("scroll", roll, { passive: true }); addEventListener("keydown", wait); document.addEventListener("visibilitychange", shown);
    wait();
    return () => { clearTimeout(timer); removeEventListener("pointermove", wait); removeEventListener("scroll", roll); removeEventListener("keydown", wait); document.removeEventListener("visibilitychange", shown); };
  }, []);
}
