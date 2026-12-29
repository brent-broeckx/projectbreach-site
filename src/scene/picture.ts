import * as THREE from "three";

/**
 * Turns the lit scene into the picture on the page: glow, tone curve, lens. It replaces the stock effect chain of three.js,
 * which ran seven passes at full size. Here only the last pass is full size, the glow is made from small copies.
 */
const vertexShader = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const shader = (uniforms: Record<string, unknown>, fragmentShader: string, more: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), vertexShader, fragmentShader, depthTest: false, depthWrite: false, ...more });

export function picture(renderer: THREE.WebGLRenderer, strength: number) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false } as const;
  const lit = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const small = [4, 8, 16, 32].map((by) => ({ by, target: new THREE.WebGLRenderTarget(4, 4, half) }));
  // Four reads that each average four pixels, so nothing bright slips between them and flickers. keep: only what is brighter than white.
  const down = shader({ map: null, px: new THREE.Vector2(), keep: 0 }, `uniform sampler2D map; uniform vec2 px; uniform float keep; varying vec2 v;
    void main(){ vec3 c = .25 * (texture2D(map, v + px * vec2(-1., -1.)).rgb + texture2D(map, v + px * vec2(1., -1.)).rgb + texture2D(map, v + px * vec2(-1., 1.)).rgb + texture2D(map, v + px).rgb);
      float l = dot(c, vec3(.2126, .7152, .0722)); gl_FragColor = vec4(min(c, 24.) * mix(1., smoothstep(1.05, 1.06, l), keep), 1.); }`);
  const up = shader({ map: null, px: new THREE.Vector2() }, `uniform sampler2D map; uniform vec2 px; varying vec2 v;
    void main(){ vec3 c = texture2D(map, v).rgb * 4.; for (int i = -1; i <= 1; i += 2) { float f = float(i); c += 2. * (texture2D(map, v + px * vec2(f, 0.)).rgb + texture2D(map, v + px * vec2(0., f)).rgb) + texture2D(map, v + px * vec2(f, f)).rgb + texture2D(map, v + px * vec2(f, -f)).rgb; }
      gl_FragColor = vec4(c / 16., 1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
  // The game's own Neon Night grade in short: color splits towards the edges, corners fall away, a little grain.
  const last = shader({ map: lit.texture, glow: small[0].target.texture, strength, time: 0, flash: 0 }, `uniform sampler2D map, glow; uniform float strength, time, flash; varying vec2 v;
    float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main(){ vec2 d = v - .5; float r = dot(d, d); vec2 k = d * r * .022;
      gl_FragColor = vec4(texture2D(map, v - k).r, texture2D(map, v).g, texture2D(map, v + k).b, 1.);
      gl_FragColor.rgb += texture2D(glow, v).rgb * strength;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 c = gl_FragColor.rgb * (1. - smoothstep(.12, .62, r) * .75); c += (n(v) - .5) * .022 + flash * vec3(1., .93, .9) * (1. - r); gl_FragColor = vec4(c, 1.); }`);

  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), last), stage = new THREE.Scene(), eye = new THREE.Camera();
  sheet.frustumCulled = false; stage.add(sheet);
  const pass = (material: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget | null, to: THREE.WebGLRenderTarget | null, reach = 1) => {
    if (from) { material.uniforms.map.value = from.texture; (material.uniforms.px.value as THREE.Vector2).set(reach / from.width, reach / from.height); }
    sheet.material = material; renderer.setRenderTarget(to); renderer.render(stage, eye);
  };

  return {
    lens: last.uniforms as { time: { value: number }; flash: { value: number } },
    target: lit,
    async prepare(scene: THREE.Scene, camera: THREE.Camera) {
      // What a program looks like depends on where it draws to, so each is built for its own target.
      const build = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { sheet.material = m; renderer.setRenderTarget(to); return renderer.compileAsync(stage, eye); };
      renderer.setRenderTarget(lit);
      const jobs = [renderer.compileAsync(scene, camera), build(down, small[0].target), build(up, small[0].target), build(last, null)];
      await Promise.all(jobs);
    },
    resize(w: number, h: number) {
      lit.setSize(w, h);
      for (const s of small) s.target.setSize(Math.max(1, Math.round(w / s.by)), Math.max(1, Math.round(h / s.by)));
    },
    render(scene: THREE.Scene, camera: THREE.Camera) {
      renderer.autoClear = true;
      renderer.setRenderTarget(lit); renderer.render(scene, camera);
      down.uniforms.keep.value = 1; pass(down, lit, small[0].target);
      down.uniforms.keep.value = 0; for (let i = 1; i < small.length; i++) pass(down, small[i - 1].target, small[i].target, 0.5);
      // Every copy adds itself to the next larger one.
      renderer.autoClear = false;
      for (let i = small.length - 1; i > 0; i--) pass(up, small[i].target, small[i - 1].target);
      renderer.autoClear = true;
      pass(last, null, null);
    },
    dispose() { lit.dispose(); for (const s of small) s.target.dispose(); for (const m of [down, up, last]) m.dispose(); sheet.geometry.dispose(); },
  };
}
