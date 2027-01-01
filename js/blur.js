// Motion blur, after Art of Touge's slow shutter: the world smears along the way you are going, the car stays sharp.
// Two kinds of smear at once: toward and away from the point you are heading for (foe), and straight across (pan), for cameras that stand still and turn to follow
export function makeBlur(T, scene, R, film) {
  const rt = () => new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), one = rt(), two = rt(), mask = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }), white = new T.MeshBasicMaterial({ color: '#fff', fog: false, side: T.DoubleSide });
  const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, m: { value: mask.texture }, foe: { value: new T.Vector2(0.5, 0.5) }, pan: { value: new T.Vector2() }, amount: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 v; uniform sampler2D t, m; uniform vec2 foe, pan; uniform float amount;
  float car(vec2 p) { return smoothstep(0.05, 0.5, texture2D(m, p).r); }
  void main() { vec3 c = texture2D(t, v).rgb; float k = car(v); if (k > 0.99) { gl_FragColor = vec4(c, 1.0); return; }
    vec2 d = (foe - v) * amount + pan; vec3 sum = c; float n = 1.0;
    for (int i = 0; i < 16; i++) { float s = (float(i) + 0.5) / 16.0 - 0.5; vec2 q = v + d * s; float w = (1.0 - abs(s) * 1.6) * (1.0 - car(q)); sum += texture2D(t, q).rgb * w; n += w; } // it fades out at both ends, and never picks up the car
    gl_FragColor = vec4(mix(sum / n, c, k), 1.0); }` });
  const quad = new T.Scene(), pane = new T.Mesh(new T.PlaneGeometry(2, 2), mat), a = new T.Vector3(), b = new T.Vector3(), foe = new T.Vector2(0.5, 0.5), pan = new T.Vector2(); quad.add(pane); let amount = 0, side = 0;
  const pass = (from, to, k) => { const u = mat.uniforms; u.t.value = from.texture; u.foe.value.copy(foe); u.amount.value = amount * k; u.pan.value.copy(pan).multiplyScalar(k); R.setRenderTarget(to); R.render(quad, film.cam); };
  return {
    size(w, h) { for (const o of [one, two, mask]) o.setSize(w, h); },
    reset() { amount = side = 0; pan.set(0, 0); },
    // v: how the car is moving, p: where it is. still: the camera stands in one place, or hangs above, and follows the car
    step(dt, v, p, cam, still) {
      if (!dt) return; const speed = Math.hypot(...v), mph = speed * 2.237, want = Math.max(0, Math.min(1, (mph - 15) / 75)) ** 1.4, ease = 1 - Math.exp(-dt * 1.5); cam.updateMatrixWorld();
      amount += ((still ? 0 : want * 0.11) - amount) * (still ? 1 : ease); side += ((still ? want : 0) - side) * (still ? ease : 1); pan.set(0, 0); if (speed < 1) return;
      if (still) { a.set(...p).project(cam); b.set(p[0] + v[0] * 0.02, p[1] + v[1] * 0.02, p[2] + v[2] * 0.02).project(cam); pan.set((b.x - a.x) / 2, (b.y - a.y) / 2).multiplyScalar(2.2 * side); if (pan.length() > 0.09) pan.setLength(0.09); return; }
      a.set(...v).multiplyScalar(200 / speed).add(cam.position); b.copy(a).applyMatrix4(cam.matrixWorldInverse); if (b.z > 0) a.set(...v).multiplyScalar(-200 / speed).add(cam.position); a.project(cam); // looking back, the world closes in on the point behind you
      const to = (x) => Math.max(-0.5, Math.min(1.5, (x + 1) / 2)), g = 1 - Math.exp(-dt * 12); foe.x += (to(a.x) - foe.x) * g; foe.y += (to(a.y) - foe.y) * g; },
    // gives back the picture to show. sharp: the things that do not smear; glows: their lights
    apply(cam, sharp, glows) {
      if (amount < 0.0008 && pan.length() < 0.0008) return film.rt; const was = cam.layers.mask, over = scene.overrideMaterial, back = scene.background, auto = R.autoClear;
      for (const o of sharp) o.traverse((q) => q.layers.enable(1)); for (const o of glows) o.layers.enable(2);
      scene.background = null; scene.overrideMaterial = white; cam.layers.set(1); R.setRenderTarget(mask); R.clear(); R.autoClear = false; R.render(scene, cam); scene.overrideMaterial = over; cam.layers.set(2); R.render(scene, cam);
      R.autoClear = auto; scene.background = back; cam.layers.mask = was; pass(film.rt, one, 1); pass(one, two, 1 / 14); return two; }, // the short second pass fills the gaps, so it is a smear and not a row of copies
    get amount() { return amount; },
  };
}
