import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { picture } from "./picture.ts";
import { loadRoom } from "/src/scene/room.ts";

/**
 * The still at the top of the page (public/img/hero.webp) and the picture for shared links (public/share.jpg): a stage curtain with the
 * game's logo on it, a follow spot and the show's flying cameras. It was a live scene once, which was too heavy for a web page.
 * tools/hero.sh makes both pictures.
 */
const ROSE = 0xff1f4f, BLUE = 0x3a48ff;
/** x is a share of half the visible width, y of half the height. z is depth, s is size. No camera hangs in front of a letter. */
const SEATS = [
  { x: 0.6, y: 0.2, z: 3.2, s: 2.1 },
  { x: -0.93, y: 0.6, z: 0.6, s: 1 },
  { x: 0.9, y: 0.66, z: -1.6, s: 1 },
  { x: 0.24, y: 0.72, z: -1.4, s: 0.85 },
  { x: 0.27, y: -0.12, z: 0.8, s: 0.74 },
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

/** The logo of the title screen: the words, the sign and its light on top of each other. */
async function logo() {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  for (const name of ["sign", "lit", "words"]) {
    const i = new Image(); i.src = `/tools/hero/${name}.png`; await i.decode();
    if (name === "sign") { c.width = i.width; c.height = i.height; }
    g.drawImage(i, 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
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

export async function still(canvas: HTMLCanvasElement, w: number, h: number) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, depth: false, preserveDrawingBuffer: true });
  renderer.setClearColor(0x06030f);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = 14;

  // Everything that has to arrive is asked for at once.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [environment, { scene: file }] = await Promise.all([loadRoom(), loader.loadAsync(`/model/runner.glb`)]);
  scene.environment = environment;
  scene.environmentIntensity = 0.85;

  const [cloth, tone] = folds();
  // Cloth and paint do not shine, so the two surfaces that fill the screen get the cheapest light there is.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xa80d30, map: tone, normalMap: cloth, normalScale: new THREE.Vector2(0.8, 0) }));
  wall.position.z = -5; wall.receiveShadow = true; scene.add(wall);

  // It carries its own light, and takes some of the color and the shadows of the stage.
  const word = await logo();
  const title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x26221f, map: word.map, transparent: true, emissive: 0xffffff, emissiveMap: word.map, emissiveIntensity: 0.82 }));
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
  const cameras = SEATS.map((_, i) => {
    const hold = new THREE.Group(), body = new THREE.Group(), kind = i ? "far" : "near";
    body.add(parts(kind).clone(), parts("shade").clone());
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
    halo.position.set(0, -0.04, 0.4); halo.scale.setScalar(0.9); body.add(halo);
    hold.add(body); scene.add(hold);
    return { hold, body, halo, fans: [`${kind}-fan0`, `${kind}-fan1`].map((n) => body.getObjectByName(n)!), seed: i * 7.3 + 1 };
  });

  const film = picture(renderer, 0.42);
  // The graphics driver builds its programs in the background. Until it is done the page keeps scrolling and the curtain stays dark.
  await film.prepare(scene, camera);

  const at = (z: number) => { const h = Math.tan(THREE.MathUtils.degToRad(15)) * (14 - z); return { h, w: h * camera.aspect }; };
  renderer.setSize(w, h, false); film.resize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  const back = at(-5); wall.scale.set(back.w * 2.5, back.h * 2.6, 1); for (const t of [cloth, tone]) t.repeat.set((back.w * 2.5) / 7, 1);

  // The page shows its own text below 65% of the height, so the logo ends there. Its picture has room around it: the logo itself goes from
  // 6.5% to 93% of the width and from 11.5% to 87.5% of the height.
  const near = at(-4.6), px = (near.h * 2) / h, tall = (h * 0.565 * px) / 0.76, wide = tall * word.ratio;
  title.scale.set(wide, tall, 1);
  title.position.set(-near.w + w * 0.03 * px + wide * (0.5 - 0.065), near.h - h * 0.088 * px - tall * (0.5 - 0.115), -4.6);

  const eye = new THREE.Vector2(-0.3, 0.3), look = at(8), aim = new THREE.Vector3(eye.x * look.w * 2.4, eye.y * look.h * 2.4, 8);
  follow.target.position.set(eye.x * near.w, eye.y * near.h, -4.8);
  cameras.forEach((c, i) => {
    const s = SEATS[i], v = at(s.z);
    c.hold.position.set(s.x * v.w, s.y * v.h, s.z); c.hold.scale.setScalar(s.s);
    c.body.lookAt(aim); c.body.rotateZ(Math.sin(c.seed * 1.1) * 0.07);
    c.fans[0].rotation.x = i; c.fans[1].rotation.x = -i;
  });
  film.lens.time.value = 1; film.render(scene, camera);
}
