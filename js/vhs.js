// The VHS tape look. Two halves that move together: a shader for the 3D picture, and a thin layer of scan lines and static over everything else.
export const VHS = {
  uniforms: (T) => ({ vhs: { value: 0 }, time: { value: 0 }, band: { value: -1 }, hop: { value: 0 }, big: { value: 1 } }),
  shader: `uniform float vhs, time, band, hop, big;
  float rnd(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec3 tape(sampler2D t, vec2 v, vec2 px) {
    float row = floor(v.y * 240.0), tick = floor(time * 24.0), near = exp(-pow((v.y - band) * 16.0, 2.0)), foot = smoothstep(0.035, 0.0, v.y);
    // every line of the tape sits a hair left or right of where it should. Worse in the tracking band and at the very bottom
    float push = (rnd(vec2(row, tick)) - 0.5) * 0.0011 + sin(v.y * 9.0 + time * 1.7) * 0.0006 + near * ((rnd(vec2(row, tick + 7.0)) - 0.35) * 0.02) + foot * (0.03 + 0.02 * rnd(vec2(row, tick + 3.0)));
    vec2 u = vec2(clamp(v.x + push * vhs, 0.0, 1.0), clamp(v.y + hop * vhs, 0.0, 1.0)), d = vec2(px.x, 0.0);
    const vec3 Y = vec3(0.299, 0.587, 0.114); vec3 mid = texture2D(t, u).rgb, a = texture2D(t, u - d * 0.7).rgb, b = texture2D(t, u + d * 0.7).rgb;
    float y = dot(mid * 0.5 + (a + b) * 0.25, Y); y += (dot(mid, Y) - dot(texture2D(t, u - d * 1.8).rgb, Y)) * 0.22; // a little soft, then the bright halo a tape deck adds to edges
    vec3 c = vec3(0.0); for (int i = 0; i < 7; i++) c += texture2D(t, u + d * (1.0 - float(i) * 1.5)).rgb; c /= 7.0; vec3 hue = c - dot(c, Y); // color is smeared wide and lands late
    hue += vec3(0.018, -0.006, 0.015) * (rnd(vec2(row * 0.25, tick)) - 0.5) * 2.0;
    vec3 o = vec3(y) + hue * (1.12 - 0.7 * near); o = o * 1.04 + vec3(0.034, 0.028, 0.042); // blacks never go fully black
    vec2 g = floor(gl_FragCoord.xy / max(1.0, big)); o += (rnd(g + tick * 17.0) - 0.5) * (0.022 + 0.12 * near + 0.14 * foot);
    float streak = step(0.985 - 0.09 * near - 0.05 * foot, rnd(vec2(floor(v.x * 26.0 + rnd(vec2(row, tick)) * 26.0), row + tick * 3.0))) * (near * 0.6 + foot * 0.4); o = mix(o, vec3(0.93, 0.95, 1.0), streak);
    return mix(mid, o, vhs);
  }`,
};
export class Tape {
  constructor(u) {
    this.u = u; this.amount = -1; this.next = 0; this.y = -1; this.wait = 5; this.last = 0; this.hop = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = this.el = document.createElement('div'); el.id = 'vhs'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><b></b><u></u>'; document.body.append(el); [this.grain, this.bar, this.lines] = el.children;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 9; } g.putImageData(d, 0, 0); this.grain.style.backgroundImage = `url(${c.toDataURL()})`;
    g.clearRect(0, 0, 128, 128); for (let i = 0; i < 90; i++) { const y = 64 + (Math.random() + Math.random() + Math.random() - 1.5) * 60; g.fillStyle = `rgba(235,240,255,${0.15 + Math.random() * 0.5})`; g.fillRect(Math.random() * 128 | 0, y | 0, 3 + Math.random() * 14 | 0, 1); } this.bar.style.backgroundImage = `url(${c.toDataURL()})`;
  }
  step(amount, big) {
    if (amount !== this.amount) { this.amount = amount; this.u.vhs.value = amount; this.el.hidden = !amount; this.el.style.opacity = amount; } if (!amount) return;
    const t = performance.now() / 1000, dt = Math.min(0.1, t - this.last); this.last = t; this.u.big.value = big; if (this.calm) return; this.u.time.value = t % 600;
    // the tracking band: rolls up the picture now and then
    if (this.y < 0) { this.bar.style.visibility = 'hidden'; if ((this.wait -= dt) <= 0) this.y = 0.001; } else { this.y += dt * 0.27; this.bar.style.visibility = ''; if (this.y > 1.15) { this.y = -1; this.wait = 9 + Math.random() * 9; } } this.u.band.value = this.y < 0 ? -1 : this.y;
    this.hop = Math.random() < dt * 0.12 ? 0.006 : this.hop * Math.exp(-dt * 14); this.u.hop.value = this.hop;
    if (t < this.next) return; this.next = t + 1 / 20; this.grain.style.transform = `translate(${-Math.random() * 25}%,${-Math.random() * 25}%)`; this.bar.style.transform = `translate(${-Math.random() * 25}%,${(1 - this.y) * innerHeight - this.bar.offsetHeight / 2}px)`;
  }
}
