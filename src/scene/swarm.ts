import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { picture } from "./picture";
import { loadRoom } from "./room";

/**
 * The top of the page: a stage curtain with the title on it, a follow spot that finds the visitor's pointer,
 * and the show's flying cameras, which never look anywhere else.
 */
const ROSE = 0xff1f4f, BLUE = 0x3a48ff;
/** x is a share of half the visible width, y of half the height. z is depth, s is size. */
type Seat = { x: number; y: number; z: number; s: number; lag: number };
const WIDE: Seat[] = [
  { x: 0.58, y: 0.2, z: 3.2, s: 2.1, lag: 5 },
  { x: -0.72, y: 0.66, z: 0.6, s: 1.15, lag: 3.2 },
  { x: 0.9, y: 0.66, z: -1.6, s: 1, lag: 2.6 },
  { x: 0.16, y: 0.74, z: -1.4, s: 0.85, lag: 2.2 },
  { x: 0.3, y: -0.05, z: 0.8, s: 0.74, lag: 3.8 },
  { x: -0.97, y: 0.02, z: -1.8, s: 0.8, lag: 1.9 },
];
const TALL: Seat[] = [
  { x: 0.16, y: 0.3, z: 2.4, s: 1.7, lag: 5 },
  { x: -0.78, y: 0.72, z: -0.6, s: 0.8, lag: 3 },
  { x: 0.84, y: 0.78, z: -1.2, s: 0.7, lag: 2.4 },
  { x: -0.86, y: 0.02, z: -1, s: 0.62, lag: 2.1 },
];

/** Heavy cloth: a normal map for the folds and a color map that lets the valleys go dark. The folds wander a little on the way down. */
function folds() {
  const w = 512, h = 64, part = [[5, 1, 0.4], [11, 0.42, 1.3], [17, 0.26, 4.1], [31, 0.1, 2.2]];
  const make = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; return { c, g, d: g.createImageData(w, h) }; };
  const bump = make(), tone = make();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = y / h, t = (x / w) * Math.PI * 2 + 0.05 * Math.sin(v * 5) + 0.02 * Math.sin(v * 13 + 1);
    let up = 0, slope = 0;
    for (const [f, k, o] of part) { up += k * Math.sin(t * f + o); slope += k * f * 0.13 * Math.cos(t * f + o); }
    const l = Math.hypot(slope, 1), i = (y * w + x) * 4, deep = Math.min(1, Math.max(0, (up + 1.15) / 2.1)), k = 255 * (0.05 + 0.95 * deep * deep * (3 - 2 * deep));
    bump.d.data.set([(-slope / l) * 127 + 128, 128, (1 / l) * 127 + 128, 255], i);
    tone.d.data.set([k, k, k, 255], i);
  }
  return [bump, tone].map(({ c, g, d }, i) => {
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
    if (i) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

/** Both words set to the same width, one above the other. */
function lettering(aniso: number) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, W = 2048;
  const lines = ["PROJECT", "BREACH"].map((text) => {
    g.font = "900 1000px Display";
    const m = g.measureText(text), size = (1000 * (W - 16)) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    return { text, size, x: (m.actualBoundingBoxLeft * size) / 1000 + 8, tall: (g.measureText("H").actualBoundingBoxAscent * size) / 1000 };
  });
  const gap = 70;
  c.width = W; c.height = Math.ceil(lines[0].tall + lines[1].tall + gap + 48);
  g.fillStyle = "#fff";
  let y = 24;
  for (const l of lines) { y += l.tall; g.font = `900 ${l.size}px Display`; g.fillText(l.text, l.x, y); y += gap; }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso; t.generateMipmaps = true;
  return { map: t, ratio: c.width / c.height };
}

function glowDot() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,190,110,1)"); r.addColorStop(0.18, "rgba(255,110,40,.55)"); r.addColorStop(0.5, "rgba(255,40,60,.14)"); r.addColorStop(1, "rgba(255,30,80,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export async function swarm(canvas: HTMLCanvasElement, calm: boolean, ready: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, depth: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x06030f);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 14;

  // Everything that has to arrive is asked for at once.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [environment, { scene: file }] = await Promise.all([loadRoom(), loader.loadAsync(`${import.meta.env.BASE_URL}model/runner.glb`), document.fonts.load('900 100px "Display"')]);
  scene.environment = environment;
  scene.environmentIntensity = 0.85;

  const [cloth, tone] = folds();
  // Cloth and paint do not shine, so the two surfaces that fill the screen get the cheapest light there is.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xa80d30, map: tone, normalMap: cloth, normalScale: new THREE.Vector2(0.8, 0) }));
  wall.position.z = -5; wall.receiveShadow = true; scene.add(wall);

  const word = lettering(renderer.capabilities.getMaxAnisotropy());
  const title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xfff0dc, map: word.map, transparent: true, alphaTest: 0.02, emissive: ROSE, emissiveMap: word.map, emissiveIntensity: 0.18 }));
  title.position.z = -4.6; title.receiveShadow = true; scene.add(title);

  const follow = new THREE.SpotLight(0xffdfc0, 300, 0, 0.21, 0.28, 1.6);
  follow.position.set(-2.5, 8.5, 12); follow.castShadow = true; follow.shadow.mapSize.set(1024, 1024); follow.shadow.radius = 2.5; follow.shadow.bias = -0.0004; follow.shadow.normalBias = 0.02;
  follow.shadow.camera.near = 4; follow.shadow.camera.far = 30;
  scene.add(follow, follow.target);
  const wash = (c: number, k: number, x: number, y: number, z: number) => { const l = new THREE.PointLight(c, k, 0, 1.8); l.position.set(x, y, z); scene.add(l); return l; };
  const left = wash(ROSE, 30, -9, 4, 1), right = wash(BLUE, 92, 10, 3, 1), low = wash(0xb01cff, 16, 0, -6, -1);

  // Made by tools/runner.mjs: one version with every detail, one for the small cameras, one that only throws shadows.
  const parts = (kind: string) => file.getObjectByName(kind)!;
  // Writes nothing to the picture, but the lamp still sees it.
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide });
  parts("shade").traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.material = unseen; } });
  const dot = glowDot();
  const cameras = WIDE.map((_, i) => {
    const hold = new THREE.Group(), body = new THREE.Group(), kind = i ? "far" : "near";
    body.add(parts(kind).clone(), parts("shade").clone());
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    halo.position.set(0, -0.04, 0.4); halo.scale.setScalar(0.9); body.add(halo);
    hold.add(body); scene.add(hold);
    return { hold, body, halo, fans: [`${kind}-fan0`, `${kind}-fan1`].map((n) => body.getObjectByName(n)!), seed: i * 7.3 + 1, aim: new THREE.Vector3(0, 0, 20) };
  });

  const film = picture(renderer, 0.42);
  // The graphics driver builds its programs in the background. Until it is done the page keeps scrolling and the curtain stays dark.
  await film.prepare(scene, camera);

  let seats = WIDE, pixels = 1.5e6;
  const pointer = new THREE.Vector2(-0.3, 0.3), eased = pointer.clone();
  let touched = -99, clock = 0, last = 0, frame = 0, flash = 0, seen = true, scroll = 0;
  const at = (z: number) => { const h = Math.tan(THREE.MathUtils.degToRad(15)) * (14 - z); return { h, w: h * camera.aspect }; };

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(pixels / (w * h)));
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); film.resize(canvas.width, canvas.height);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const tall = camera.aspect < 0.95; seats = tall ? TALL : WIDE;
    const back = at(-5); wall.scale.set(back.w * 2.5, back.h * 2.6, 1); for (const t of [cloth, tone]) t.repeat.set((back.w * 2.5) / 7, 1);
    // The page keeps its text below this line. On a wide screen the words start at the page margin.
    const near = at(-4.6), px = (near.w * 2) / w, edge = Math.min(56, Math.max(20, w * 0.035)) * px;
    const tw = tall ? near.w * 2 - edge * 2 : Math.min(near.w * 1.36, near.h * 2 * 0.585 * word.ratio);
    title.scale.set(tw, tw / word.ratio, 1);
    title.position.x = tall ? 0 : -near.w + edge + tw / 2;
    title.position.y = near.h - (tall ? 92 : 84) * px - tw / word.ratio / 2;
    cameras.forEach((c, i) => { c.hold.visible = i < seats.length; });
    if (calm) draw(0);
  }

  const goal = new THREE.Vector3(), spot = new THREE.Vector3(), shot = new THREE.Vector3();
  function draw(dt: number) {
    clock += dt;
    // Left alone, the light wanders off and searches the curtain by itself.
    if (clock - touched > 3.5 && !calm) pointer.set(Math.sin(clock * 0.43) * 0.72, 0.16 + Math.sin(clock * 0.71 + 1) * 0.36);
    eased.lerp(pointer, calm ? 1 : 1 - Math.exp(-dt * 4.2));
    const back = at(-4.6);
    spot.set(eased.x * back.w, eased.y * back.h, -4.8);
    follow.target.position.copy(spot);
    const near = at(8);
    cameras.forEach((c, i) => {
      const s = seats[i];
      if (!s) return;
      const v = at(s.z), t = clock * 0.55 + c.seed;
      c.hold.position.set(s.x * v.w + Math.sin(t * 0.8) * 0.16 + eased.x * -0.18 * (s.z + 3), s.y * v.h + Math.sin(t * 1.35) * 0.13 + scroll * (1.5 + s.z * 0.8), s.z + Math.sin(t * 0.6) * 0.2);
      c.hold.scale.setScalar(s.s);
      goal.set(pointer.x * near.w * 2.4, pointer.y * near.h * 2.4 - scroll * 3, 8);
      c.aim.lerp(goal, calm ? 1 : 1 - Math.exp(-dt * s.lag));
      c.body.lookAt(c.aim);
      c.body.rotateZ(Math.sin(t * 1.1) * 0.07);
      c.fans[0].rotation.x = clock * 17 + i; c.fans[1].rotation.x = -clock * 17 + i;
      (c.halo.material as THREE.SpriteMaterial).opacity = 0.46 + Math.sin(clock * 2.3 + c.seed) * 0.08;
    });
    cloth.offset.x = tone.offset.x = Math.sin(clock * 0.35) * 0.004;
    // Mains flicker on the rose wash, never enough to strobe.
    left.intensity = 30 + Math.sin(clock * 1.7) * 5; right.intensity = 92 + Math.sin(clock * 1.1 + 2) * 11;
    // A camera takes a picture. The lamp below lends itself for that moment, because every extra lamp costs time in every frame.
    flash *= Math.exp(-dt * 9);
    if (flash > 0.06) { low.color.set(0xffffff); low.position.copy(shot); low.intensity = flash * 260; } else { low.color.set(0xb01cff); low.position.set(0, -6, -1); low.intensity = 16; }
    film.lens.flash.value = flash * 0.16; film.lens.time.value = calm ? 0 : clock % 10;
    film.render(scene, camera);
  }
  // On a fast display every second or third refresh is plenty, and evenly spaced frames look calmer than as many as fit.
  let skip = 1, turn = 0, gaps: number[] = [], beat = 0, late = 0;
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const gap = now - beat; beat = now;
    if (!seen || document.hidden) { gaps = []; last = now; return; }
    gaps.push(gap);
    if (gaps.length === 45) {
      const typical = gaps.reduce((a, b) => a + b) / 45, refresh = gaps.sort((a, b) => a - b)[22]; gaps = [];
      // Under 45 a second twice in a row means the computer cannot keep up: a smaller picture, never a stutter.
      late = typical > 22 ? late + 1 : 0;
      if (late > 1 && pixels > 0.5e6) { pixels *= 0.62; late = 0; resize(); }
      if (!late) skip = Math.max(1, Math.floor(1000 / refresh / 58));
    }
    if (++turn % skip) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    draw(dt);
  }

  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); touched = clock;
    if (calm) draw(0);
  };
  const press = (e: PointerEvent) => {
    if (calm || !(e.target as HTMLElement).closest("[data-stage]") || (e.target as HTMLElement).closest("a, button")) return;
    const c = cameras[Math.floor(Math.random() * seats.length)]; shot.copy(c.hold.position).add(new THREE.Vector3(0, 0.4, 1.4)); flash = 1;
  };
  const roll = () => { scroll = Math.min(1.2, scrollY / innerHeight); };
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }), fit = new ResizeObserver(resize);
  addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", press); addEventListener("scroll", roll, { passive: true });
  watch.observe(canvas); fit.observe(canvas); resize(); roll(); draw(0.016); ready();
  if (!calm) frame = requestAnimationFrame((t) => { last = t; loop(t); });

  return () => {
    cancelAnimationFrame(frame); removeEventListener("pointermove", move); removeEventListener("pointerdown", press); removeEventListener("scroll", roll);
    watch.disconnect(); fit.disconnect(); film.dispose(); renderer.dispose();
  };
}
