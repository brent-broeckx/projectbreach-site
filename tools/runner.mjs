// Makes the flying camera of the home page cheap to draw: art/out/runner.glb in, public/model/runner.glb out.
// Three versions share one file. near: every detail. far: for the small ones. shade: a rough shape that only throws shadows.
// Each has one body and two fans, so a camera is three draw calls instead of twenty-nine.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, dequantize, joinPrimitives, meshopt, palette, prune, simplifyPrimitive, transformPrimitive, unweld, weld, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const [from = "public/model/runner.glb", to = "public/model/runner.glb"] = process.argv.slice(2);
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(from), root = doc.getRoot(), scene = root.listScenes()[0];
await doc.transform(dequantize(), dedup(), palette({ min: 1 }));

const old = root.listNodes(), find = (n) => old.find((x) => x.getName() === n);
const parts = { body: ["body", "optics"], fan0: ["fan0"], fan1: ["fan1"] }, material = root.listMaterials()[0];
console.log("materials", root.listMaterials().length);
const joined = {}, place = {};
for (const [name, nodes] of Object.entries(parts)) {
  const prims = [];
  // The fans turn around their own origin, so they keep it. Everything else moves into the space of the scene.
  for (const n of nodes) for (const p of find(n).getMesh().listPrimitives()) {
    const c = p.clone();
    for (const s of p.listSemantics()) c.setAttribute(s, p.getAttribute(s).clone());
    if (p.getIndices()) c.setIndices(p.getIndices().clone());
    if (name === "body") transformPrimitive(c, find(n).getWorldMatrix());
    prims.push(c);
  }
  joined[name] = joinPrimitives(prims);
  place[name] = name === "body" ? null : find(name).getWorldMatrix();
}
const count = (p) => p.getIndices().getCount() / 3;
for (const [lod, ratio, error] of [["near", 1, 0], ["far", 0.2, 0.012], ["shade", 0.1, 0.02]]) {
  const group = doc.createNode(lod);
  for (const name of Object.keys(parts)) {
    let p = joined[name].clone();
    for (const s of p.listSemantics()) p.setAttribute(s, p.getAttribute(s).clone());
    p.setIndices(p.getIndices().clone());
    if (lod === "shade") for (const s of p.listSemantics()) if (s !== "POSITION") p.setAttribute(s, null);
    weldPrimitive(p);
    if (ratio < 1) p = simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error, lockBorder: false }) ?? p;
    p.setMaterial(lod === "shade" ? null : material);
    const node = doc.createNode(`${lod}-${name}`).setMesh(doc.createMesh(`${lod}-${name}`).addPrimitive(p));
    if (place[name]) node.setMatrix(place[name]);
    group.addChild(node);
    console.log(lod, name, count(p));
  }
  scene.addChild(group);
}
for (const n of old) n.dispose();
await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(to, doc);
