import * as THREE from "three";

/** The dark room with neon strips that the enamel and chrome of the cameras mirror. */
export function bakeRoom(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  const strip = (x: number, y: number, z: number, w: number, h: number, c: number, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  strip(-6, 1, 1, 2, 9, 0xff1f4f, 14); strip(6, 1.5, -1, 2, 9, 0x3a48ff, 16); strip(0, 7, 1, 7, 1.6, 0xff6a9a, 5); strip(1.5, -6, 3, 6, 2, 0xffa032, 3.4); strip(-2, 3, 8, 3, 1, 0xfff0e4, 5);
  return pm.fromScene(room, 0.02, 0.1, 100, { size: SIDE });
}
export const SIDE = 256;
/** Sharp to rough, exactly the sizes three.js makes itself. The last one lights every matte surface. */
export const LEVELS = [256, 128, 64, 32, 16, 8];

/** Baking takes a quarter of a second in which the page hangs, so the result is a file. tools/room.html makes it. */
export async function loadRoom() {
  const file = await fetch(`${import.meta.env.BASE_URL}model/room.bin`);
  if (!file.ok || !file.body) throw new Error("model/room.bin is missing");
  const data = new Uint16Array(await new Response(file.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  let at = 0;
  const faces = Array.from({ length: 6 }, () => ({ width: SIDE, height: SIDE, mipmaps: LEVELS.map((n) => ({ width: n, height: n, data: data.subarray(at, (at += n * n * 4)) })) }));
  // Not compressed at all, but this is the kind of cube texture that takes its own rough levels along.
  const t = new THREE.CompressedCubeTexture(faces as unknown as THREE.CompressedTextureMipmap[], THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat, THREE.HalfFloatType);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  return Object.assign(t, { isPMREMTexture: true, needsUpdate: true });
}
