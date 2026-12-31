// Fake reflections, the 90s way: nothing here is a picture of the world. It is only white, in a few shapes and strengths,
// burned into whatever is shiny. Outside the shapes come from the sun and go out in the shade. In the garage they come from the lamps.
export const SUN = [0.35, 0.83, 0.43];
export const env = { eye: { value: null }, amount: { value: 1 }, sun: { value: null }, lit: { value: null }, lamps: { value: null }, indoor: { value: 0 } }; // lit: how much sun reaches the front and the back of the car
export function setup(T, lamps) { env.eye.value = new T.Vector3(); env.sun.value = new T.Vector3(...SUN).normalize(); env.lit.value = new T.Vector2(1, 1); env.lamps.value = [0, 1, 2, 3].map((i) => new T.Vector3(...(lamps[i] || [0, 4, 0]))); }
// make a material shiny. normal: which way the surface faces, in its own space (bulged a little, so shapes slide over flat panels). power: how strong. glass: how much of the slanted window streaks. along: place along the car, front +
export function gloss(m, { normal, power = '1.0', glass = '0.0', attr = '', bend = '', along = '0.0' }) {
  m.userData.kind = [normal, power, glass, along, bend].join(); m.customProgramCacheKey = () => m.userData.kind; // so two shiny things never share the wrong recipe
  const inner = m.hasOwnProperty('onBeforeCompile') ? m.onBeforeCompile : null;
  m.onBeforeCompile = (s, r) => { if (inner) inner(s, r); for (const [k, v] of [['uEye', env.eye], ['uShine', env.amount], ['uSun', env.sun], ['uLit', env.lit], ['uLamps', env.lamps], ['uIndoor', env.indoor]]) s.uniforms[k] = v;
    s.vertexShader = attr + '\nvarying vec3 vWorld;\nvarying vec3 vFace;\nvarying vec3 vSpot;\n' + s.vertexShader.replace('#include <project_vertex>', `vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vFace = mat3(modelMatrix) * (${normal}); vSpot = position;\n#include <project_vertex>`);
    s.fragmentShader = `#define SOFT 2.6 // how soft the edges of the white shapes are. 1 is crisp
#define STRENGTH 0.62
uniform vec3 uEye;\nuniform float uShine;\nuniform vec3 uSun;\nuniform vec2 uLit;\nuniform vec3 uLamps[4];\nuniform float uIndoor;\nvarying vec3 vWorld;\nvarying vec3 vFace;\nvarying vec3 vSpot;
      float shape(vec2 p, vec2 h, float s) { vec2 d = abs(p) - h; s *= SOFT; return (1.0 - smoothstep(-s * 0.5, s * 0.5, d.x)) * (1.0 - smoothstep(-s * 0.5, s * 0.5, d.y)); }
      float over(float a, float b) { return 1.0 - (1.0 - a) * (1.0 - b); }\n` + s.fragmentShader.replace('#include <alphamap_fragment>', `{
      vec3 at = vWorld, spot = vSpot;
      vec3 fN = normalize(vFace), toEye = normalize(uEye - at); ${bend} if (dot(fN, toEye) < 0.0) fN = -fN;
      vec3 go = reflect(-toEye, fN); float burn = 0.0, panes = ${glass};
      if (uIndoor < 0.5) { // the sun, treated as if it hung lower than it does so its glare crosses the sides and the hood
        vec2 a = normalize(go.xz + 1e-5), b = normalize(uSun.xz); float turn = atan(a.x * b.y - a.y * b.x, dot(a, b)), up = asin(clamp(go.y, -1.0, 1.0)); float near = 0.8 + 0.2 * cos(turn); vec2 p = vec2(mod(turn + 1.0, 2.0) - 1.0, up - 0.34); if (up > 0.74) p.y = up - 1.12; p.x += p.y * 0.55; // the same set of shapes three times round the sky, strongest toward the sun, so there is always one crossing the car, and once more higher up for the roof and the slanted glass
        float sunlit = near * mix(uLit.y, uLit.x, clamp(${along} * 0.3 + 0.5, 0.0, 1.0));
        burn = shape(p, vec2(0.17, 0.27), 0.05); // the hot spot
        burn = over(burn, 0.65 * shape(p - vec2(0.36, 0.03), vec2(0.05, 0.36), 0.03)); // a thin bar beside it
        burn = over(burn, 0.4 * shape(p + vec2(0.5, 0.05), vec2(0.18, 0.2), 0.04)); // a wide faint block on the other side
        burn = over(burn, 0.34 * exp(-(p.x * p.x * 1.6 + p.y * p.y * 4.0))); // glow
        burn *= smoothstep(0.25, 0.7, length(go.xz)); // straight up there is no left or right, so the shapes fade instead of fanning out
        float face = clamp(0.6 + dot(fN.xz, b) * 0.5, 0.0, 1.0), k = fract((spot.z + spot.y * 0.95 + (toEye.x * b.y - toEye.z * b.x) * 1.4) / 1.7);
        burn = over(burn, panes * face * (0.42 * (1.0 - smoothstep(0.07, 0.11, abs(k - 0.35))) + 0.26 * (1.0 - smoothstep(0.015, 0.04, abs(k - 0.51)))));
        burn *= sunlit;
      } else { // the garage: each lamp over the car is a long white bar with a thin twin
        for (int i = 0; i < 4; i++) { float t = (uLamps[i].y - at.y) / max(go.y, 0.03); vec2 q = at.xz + go.xz * t - uLamps[i].xz; float ok = step(0.03, go.y);
          burn = over(burn, ok * (0.9 * shape(q, vec2(0.22, 0.95), 0.1) + 0.2 * exp(-dot(q, q) * 0.7))); burn = over(burn, ok * 0.4 * shape(q - vec2(0.55, 0.1), vec2(0.06, 0.8), 0.05)); }
        { float turn = atan(go.x, go.z), up = asin(clamp(go.y, -1.0, 1.0)); vec2 p = vec2(mod(turn + 0.7, 1.4) - 0.7, up - 0.42); p.x += p.y * 0.4; float flat_ = smoothstep(0.2, 0.6, length(go.xz)); burn = over(burn, flat_ * 0.6 * shape(p, vec2(0.2, 0.09), 0.03)); burn = over(burn, flat_ * 0.3 * shape(p + vec2(0.0, 0.2), vec2(0.26, 0.03), 0.02)); } // the far lamps, short bars along the shoulders
        float k = fract((spot.z + spot.y * 0.95 + toEye.x * 1.2) / 1.7); burn = over(burn, panes * (0.24 * (1.0 - smoothstep(0.07, 0.11, abs(k - 0.35))) + 0.15 * (1.0 - smoothstep(0.015, 0.04, abs(k - 0.51)))));
      }
      burn = clamp(burn * (${power}), 0.0, 1.0) * STRENGTH * uShine;
      diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + 1.5 * burn), vec3(1.0, 0.995, 0.97), burn * (0.45 + 0.55 * burn)); }\n#include <alphamap_fragment>`); };
  return m;
}
