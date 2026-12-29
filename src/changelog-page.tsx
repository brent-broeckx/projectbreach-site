import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { posthog } from "./lib/posthog";
import { day, updates, type Kind } from "./lib/changelog";
import { BuildFacts, Download, Footer, Header } from "./ui";

const KINDS: (Kind | "All")[] = ["All", "Added", "Changed", "Fixed"];

function Page() {
  const [kind, setKind] = useState<Kind | "All">("All");
  useEffect(() => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []);
  const list = updates.map((u) => ({ ...u, changes: u.changes.filter((c) => kind === "All" || c.kind === kind) })).filter((u) => u.changes.length);
  return (
    <>
      <Header />
      <main className="log" id="top">
        <div className="log-head">
          <h1>What&rsquo;s new</h1>
          <div>
            <p>Everything we added, changed and fixed, newest first.</p>
            <Download>Download the latest</Download>
            <BuildFacts />
          </div>
        </div>
        <div className="log-filter" role="group" aria-label="Show">
          {KINDS.map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => { setKind(k); posthog.capture("changelog_filtered", { kind: k }); }}>{k}</button>)}
        </div>
        {list.map((u) => (
          <article key={u.id} id={u.id}>
            <header><p>{day(u.date)}</p><h2>{u.title}</h2></header>
            <div>
              {kind === "All" && <p className="log-sum">{u.summary}</p>}
              {u.changes.map((c) => <section key={c.kind} className={c.kind.toLowerCase()}><h3>{c.kind}</h3><ul>{c.items.map((t) => <li key={t}>{t}</li>)}</ul></section>)}
            </div>
          </article>
        ))}
        {!list.length && <p className="log-none">Nothing here yet.</p>}
      </main>
      <Footer />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<StrictMode><Page /></StrictMode>);
