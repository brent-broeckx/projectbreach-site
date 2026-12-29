import { createReadStream, existsSync, linkSync, copyFileSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * The Download button serves whatever zip lies in download/. The newest one wins.
 * Its name, size and date reach the page through "virtual:game". Without a zip the button says so.
 * Set DOWNLOAD_URL to host the file somewhere else: size and date still come from the local zip.
 */
function game(): Plugin {
  const folder = resolve(import.meta.dirname, "download");
  const id = "virtual:game";
  let out = "";
  const newest = () => {
    if (!existsSync(folder)) return null;
    const zips = readdirSync(folder).filter((f) => f.toLowerCase().endsWith(".zip")).map((file) => ({ file, ...pick(join(folder, file)) }));
    return zips.sort((a, b) => b.time - a.time)[0] ?? null;
  };
  const pick = (path: string) => {
    const s = statSync(path);
    return { bytes: s.size, time: s.mtimeMs };
  };
  return {
    name: "game-download",
    configResolved: (c) => void (out = resolve(c.root, c.build.outDir)),
    resolveId: (source) => (source === id ? "\0" + id : undefined),
    load(source) {
      if (source !== "\0" + id) return;
      const zip = newest();
      const url = process.env.DOWNLOAD_URL ?? (zip && `./download/${encodeURIComponent(zip.file)}`);
      return `export default ${JSON.stringify(url ? { url, file: zip?.file ?? "", bytes: zip?.bytes ?? Number(process.env.DOWNLOAD_BYTES ?? 0), date: zip ? new Date(zip.time).toISOString() : process.env.DOWNLOAD_DATE ?? "" } : null)}`;
    },
    configureServer(server) {
      server.watcher.add(folder);
      const changed = (path: string) => {
        if (!path.toLowerCase().endsWith(".zip")) return;
        const mod = server.moduleGraph.getModuleById("\0" + id);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", changed).on("unlink", changed);
      server.middlewares.use("/download", (req, res, next) => {
        const zip = newest();
        if (!zip || decodeURIComponent((req.url ?? "").split("?")[0].slice(1)) !== zip.file) return next();
        res.writeHead(200, { "Content-Type": "application/zip", "Content-Length": zip.bytes, "Content-Disposition": `attachment; filename="${zip.file}"` });
        if (req.method === "HEAD") return void res.end();
        createReadStream(join(folder, zip.file)).pipe(res);
      });
    },
    closeBundle() {
      const zip = newest();
      if (!zip || process.env.DOWNLOAD_URL || !out) return;
      const to = join(out, "download", zip.file);
      mkdirSync(join(out, "download"), { recursive: true });
      rmSync(to, { force: true });
      // A hard link costs no time or disk space. Another drive needs a real copy.
      try { linkSync(join(folder, zip.file), to); } catch { copyFileSync(join(folder, zip.file), to); }
    },
  };
}

export default defineConfig({
  // Relative paths, so the site also works from a subfolder.
  base: "./",
  plugins: [react(), game()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { index: resolve(import.meta.dirname, "index.html"), changelog: resolve(import.meta.dirname, "changelog.html") } },
  },
});
