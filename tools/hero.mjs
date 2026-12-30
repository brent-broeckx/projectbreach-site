// Makes the picture at the top of the page and the one for shared links from the scene in tools/hero:  node tools/hero.mjs [folder for the raw pictures]
// The logo there is the one of the title screen: words.png, sign.png and lit.png are LogoWords, LogoSign and LogoLit from the game's
// Resources/StarBilling. Needs Chrome and ffmpeg.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "vite";

const root = resolve(import.meta.dirname, ".."), temp = mkdtempSync(join(tmpdir(), "hero-")), raw = process.argv[2] ?? temp;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await createServer({ root, server: { port: 5199, strictPort: false }, logLevel: "error" });
await server.listen();
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(temp, "chrome")}`, "about:blank"], { stdio: "ignore" });
try {
  const file = join(temp, "chrome/DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(file); i++) await wait(100);
  await wait(200);
  const port = readFileSync(file, "utf8").split("\n")[0], page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl), open = new Map(); let id = 0;
  socket.onmessage = (e) => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); };
  await new Promise((r) => (socket.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const { result: r } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await send("Page.navigate", { url: `http://localhost:${server.config.server.port}/tools/hero/index.html` });
  for (let i = 0; i < 100 && !(await run("!!window.still").catch(() => false)); i++) await wait(100);
  for (const [name, w, h] of [["hero", 1920, 1080], ["share", 1200, 630]]) {
    const png = await run(`(async () => { const c = document.createElement("canvas"); await window.still(c, ${w}, ${h}); return c.toDataURL("image/png"); })()`);
    writeFileSync(join(raw, `${name}.png`), Buffer.from(png.split(",")[1], "base64"));
  }
} finally {
  const gone = new Promise((r) => chrome.once("exit", r)); chrome.kill(); await Promise.race([gone, wait(3000)]); await server.close();
}
const make = (from, to, ...how) => execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(raw, from), ...how, join(root, to)]);
make("hero.png", "public/img/hero.webp", "-c:v", "libwebp", "-quality", "86", "-compression_level", "6");
make("share.png", "public/share.jpg", "-q:v", "3");
try { rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome still holds a file. Windows clears the folder later. */ }
