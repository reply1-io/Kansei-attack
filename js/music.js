// Music and menu sounds. All of it is original, written for this game. To swap a song, replace the mp3 in snd/ and put its length here.
//   seconds: exactly one trip round the loop. Each file has a little extra before and after that (PAD), so there is no gap when it goes round
const SONGS = { menu: { seconds: 71.11111, level: 0.9 }, shop: { seconds: 76.8, level: 0.9 }, rock: { seconds: 75.78948, level: 0.72 }, rush: { seconds: 91.42857, level: 0.72 }, finish: { level: 0.95 } };
const DRIVE = ['rock', 'rush']; // songs for driving. They take turns
const PAD = 0.12;
// where each short sound sits in snd/fx.wav: start and length, in seconds
const FX = {"move": [0.0, 0.44], "ok": [0.49, 0.855], "back": [1.395, 0.71], "no": [2.155, 0.31], "tick": [2.515, 0.03], "buy": [2.595, 1.36], "beep": [4.005, 0.52], "go": [4.575, 0.97], "split": [5.595, 0.84], "lap": [6.485, 1.25], "medal": [7.785, 2.61], "whoosh": [10.445, 0.55]};
export class Music {
  constructor() { this.ctx = null; this.files = {}; this.scene = ''; this.now = null; this.turn = Math.random() < 0.5 ? 0 : 1; this.music = 0.5; this.effects = 0.8; this.duck = 1; }
  // phones only allow sound after a touch, so this runs on every touch until it works
  wake() {
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const x = this.ctx = new A(); this.song = x.createGain(); this.song.gain.value = this.music * this.duck; this.song.connect(x.destination); this.short = x.createGain(); this.short.gain.value = this.effects; this.short.connect(x.destination); this.load('fx.wav').then((b) => { this.fxs = b; }).catch(() => {}); if (this.scene) this.play(this.scene); }
    if (this.ctx.state !== 'running' && !document.hidden) { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  volume(music, effects) { const was = this.music; this.music = music; this.effects = effects; if (!this.ctx) return; const t = this.ctx.currentTime; this.song.gain.setTargetAtTime(music * this.duck, t, 0.08); this.short.gain.setTargetAtTime(effects, t, 0.03); if (music > 0 && was <= 0 && this.scene) this.play(this.scene); if (music <= 0) { this.ask = null; this.stop(0.1); } }
  async load(f) { const b = this.files[f] || (this.files[f] = fetch('snd/' + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })); try { const a = await b; return await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(a.slice(0), ok, no); if (p && p.catch) p.catch(no); }); } catch (e) { delete this.files[f]; throw e; } }
  // which part of the game are we in? menu, shop, drive, or '' for silence
  want(scene) { if (scene === this.scene) return; this.scene = scene; this.quiet(1); if (!this.ctx) return; if (scene) this.play(scene); else { this.ask = null; this.stop(0.5); } }
  async play(scene) {
    if (this.music <= 0) return; const id = scene === 'drive' ? DRIVE[this.turn++ % DRIVE.length] : scene, S = SONGS[id], ask = this.ask = {}; this.stop(0.45); let b; try { b = await this.load(id + '.mp3'); } catch (e) { return; } if (ask !== this.ask) return;
    const x = this.ctx, s = x.createBufferSource(), g = x.createGain(), t = x.currentTime + 0.05; s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + S.seconds; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(S.level, t + 0.06); s.connect(g).connect(this.song); s.start(t, PAD); this.now = { s, g, id };
  }
  stop(fade) { const n = this.now; this.now = null; if (!n) return; const t = this.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fade / 3); n.s.stop(t + fade * 1.6); }
  quiet(k) { if (k === this.duck) return; this.duck = k; if (this.ctx) this.song.gain.setTargetAtTime(this.music * k, this.ctx.currentTime, 0.15); } // turn the song down under a jingle
  fx(n) { this.last = n; if (!this.ctx || !this.fxs || this.ctx.state !== 'running') return; const [a, l] = FX[n], s = this.ctx.createBufferSource(); s.buffer = this.fxs; s.connect(this.short); s.start(0, a, l); }
  // the short win tune when you finish a road
  async jingle() { this.last = 'finish'; if (!this.ctx || this.music <= 0) { this.fx('medal'); return; } try { const b = await this.load('finish.mp3'), s = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = SONGS.finish.level * Math.min(1, this.music * 1.6); s.buffer = b; s.connect(g).connect(this.ctx.destination); this.quiet(0.12); s.onended = () => this.quiet(1); s.start(); } catch (e) {} }
  hide(on) { if (!this.ctx) return; if (on) { const p = this.ctx.suspend(); if (p && p.catch) p.catch(() => {}); } else this.wake(); }
}
