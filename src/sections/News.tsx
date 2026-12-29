import { useRef } from "react";
import { day, updates } from "../lib/changelog";
import { useCue } from "../lib/presenter";

export function News() {
  const ref = useRef<HTMLElement>(null), [last, ...older] = updates;
  useCue(ref, "clear1");
  if (!last) return null;
  // A few of each kind, so the list shows more than the first heading.
  const top = last.changes.flatMap((c, i) => c.items.slice(0, i ? 2 : 3));
  return (
    <section ref={ref} className="news" aria-labelledby="news-title">
      <h2 id="news-title">We rebuilt it by morning</h2>
      <div className="news-grid">
        <div>
          <p className="news-date">{day(last.date)}</p>
          <h3>{last.title}</h3>
          <p>{last.summary}</p>
          <a className="button dark" href="./changelog.html">Read the changelog</a>
        </div>
        <ul>{top.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
      <ul className="news-older">
        {older.slice(0, 3).map((u) => <li key={u.id}><a href={`./changelog.html#${u.id}`}><span>{day(u.date)}</span><strong>{u.title}</strong></a></li>)}
      </ul>
    </section>
  );
}
