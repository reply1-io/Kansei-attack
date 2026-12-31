// Old console distortion. Early 3D consoles rounded every corner to a whole pixel (so shapes jitter as you move)
// and stretched textures flat across each triangle with no depth (so they bend and swim up close).
export const old = { warp: { value: 0 }, step: { value: null } }; // warp: 0 straight, 1 fully bent. step: how far corners jump, in screen units
export function age(T, root) {
  if (!old.step.value) old.step.value = new T.Vector2(0.0001, 0.0001);
  root.traverse((o) => { for (const m of [].concat(o.material || [])) {
    if (!m.isMeshBasicMaterial || m.userData.old || !m.depthTest) continue; m.userData.old = true; const inner = m.onBeforeCompile, own = m.hasOwnProperty('onBeforeCompile'), tag = 'old' + (own ? String(inner).length : '') + (m.userData.kind || '') + (m.map && m.map.generateMipmaps ? 'mip' : ''); m.customProgramCacheKey = () => tag;
    m.onBeforeCompile = (s, r) => { if (own) inner(s, r); s.uniforms.uWarp = m.userData.straight ? { value: 0 } : old.warp; s.uniforms.uStep = old.step; const map = '#ifdef USE_MAP\n varying vec3 vWarp;\n#endif\n';
      s.vertexShader = map + 'uniform float uWarp;\nuniform vec2 uStep;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_MAP
          float flatW = pow(max(gl_Position.w, 1.2), uWarp); vWarp = vec3(vUv * flatW, flatW);
        #endif
        if (gl_Position.w > 0.3) gl_Position.xy = (floor(gl_Position.xy / gl_Position.w / uStep + 0.5) * uStep) * gl_Position.w;`);
      s.fragmentShader = '#define SPARKLE 2.6\n' + map + s.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
        { // hard square texture pixels, near and far. Farther away it uses smaller copies of the picture, so the pixels do not sparkle
          vec2 at = vWarp.xy / vWarp.z, full = vec2(textureSize(map, 0)), gx = dFdx(at) * full, gy = dFdy(at) * full; float big = max(length(gx), length(gy)), small = min(length(gx), length(gy));
          float lod = ${m.map && m.map.generateMipmaps ? 'floor(max(0.0, log2(max(small, big / SPARKLE)) + 0.5))' : '0.0'}; vec2 dots = max(vec2(1.0), floor(full / exp2(lod))); diffuseColor *= textureLod(map, (floor(at * dots) + 0.5) / dots, lod); }
        #endif`); };
    m.needsUpdate = true; } });
}
