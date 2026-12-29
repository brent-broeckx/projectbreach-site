/** Every file in changelog/ is one update. See changelog/README.md for the format. */
const files = import.meta.glob<string>(["../../changelog/*.md", "!../../changelog/README.md"], { query: "?raw", import: "default", eager: true });

export type Kind = "Added" | "Changed" | "Fixed";
export type Update = { id: string; date: Date; title: string; summary: string; changes: { kind: Kind; items: string[] }[] };

function read(path: string, raw: string): Update {
  const text = raw.replace(/\r/g, ""), id = path.split("/").pop()!.replace(".md", "");
  const field = (name: string) => text.match(new RegExp(`^${name}:\\s*(.+)$`, "m"))?.[1].trim() ?? "";
  const body = text.replace(/^---[\s\S]*?---/, "").trim();
  const [summary, ...parts] = body.split(/^## /m);
  return {
    id, title: field("title") || id, date: new Date(`${field("date") || id.slice(0, 10)}T12:00:00`), summary: summary.trim(),
    changes: parts.map((p) => {
      const [kind, ...lines] = p.split("\n");
      return { kind: kind.trim() as Kind, items: lines.filter((l) => /^[-*] /.test(l)).map((l) => l.slice(2).trim()) };
    }),
  };
}
export const updates = Object.entries(files).map(([p, t]) => read(p, t)).sort((a, b) => b.id.localeCompare(a.id));
export const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
