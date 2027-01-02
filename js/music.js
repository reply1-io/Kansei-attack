// Music and menu sounds. All of it is original, written for this game. To swap a song, replace the mp3 in snd/ and put its length here.
//   start: where the loop goes back to, in seconds. seconds: how long one trip round is. begin: where the song starts the first time. drop: the moment that lands on GO!
const SONGS = {
  menu: { file: 'arcade', begin: 0.12, start: 0.12, seconds: 61.93548, level: 0.9 },
  shop: { file: 'lounge', begin: 0, start: 16.36363, seconds: 65.45456, level: 0.95 },
  drive: { file: 'jungle', begin: 0, drop: 4.500, start: 10.50000, seconds: 72.00000, level: 0.78 },
  finish: { level: 0.95 },
};
// where each short sound sits in snd/fx.wav: start and length, in seconds
const FX = {"buy": [0.0, 1.36], "beep": [1.41, 0.66], "go": [10.8555, 1.6], "split": [3.77, 0.84], "lap": [4.66, 1.25], "medal": [5.96, 2.61], "click": [8.62, 0.1602], "three": [8.8902, 0.6223], "two": [9.5725, 0.5224], "one": [10.1549, 0.6406], "action": [12.5155, 0.8126]};
export class Music {
  constructor() { this.ctx = null; this.files = {}; this.scene = ''; this.now = null; this.music = 0.5; this.effects = 0.8; this.duck = 1; }
  // phones only allow sound after a touch, so this runs on every touch until it works
  wake() {
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const x = this.ctx = new A(); this.song = x.createGain(); this.song.gain.value = this.music * this.duck; this.song.connect(x.destination); this.short = x.createGain(); this.short.gain.value = this.effects; this.short.connect(x.destination); this.load('fx.wav').then((b) => { this.fxs = b; }).catch(() => {}); if (this.scene) this.play(this.scene, this.goAt ? (this.goAt - performance.now()) / 1000 : 0); }
    if (this.ctx.state !== 'running' && !document.hidden) { const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  volume(music, effects) { const was = this.music; this.music = music; this.effects = effects; if (!this.ctx) return; const t = this.ctx.currentTime; this.song.gain.setTargetAtTime(music * this.duck, t, 0.08); this.short.gain.setTargetAtTime(effects, t, 0.03); if (music > 0 && was <= 0 && this.scene) this.play(this.scene); if (music <= 0) { this.ask = null; this.stop(0.1); } }
  async load(f) { const b = this.files[f] || (this.files[f] = fetch('snd/' + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })); try { const a = await b; return await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(a.slice(0), ok, no); if (p && p.catch) p.catch(no); }); } catch (e) { delete this.files[f]; throw e; } }
  // which part of the game are we in? menu, shop, drive, or '' for silence
  want(scene) { if (scene === this.scene) return; this.scene = scene; this.goAt = 0; this.quiet(1); if (!this.ctx) return; if (scene) this.play(scene); else { this.ask = null; this.stop(0.5); } }
  // a countdown just began: start the driving song so its drop lands on GO!, this many seconds from now
  launch(wait) { this.goAt = performance.now() + wait * 1000; this.quiet(1); if (this.ctx) this.play('drive', wait); }
  // GO! If the countdown was skipped or ran slow, jump straight to the drop
  go() { this.goAt = 0; const n = this.now; if (!n || n.id !== 'drive' || !this.ctx) { if (this.ctx && this.scene === 'drive') this.play('drive'); return; } if (Math.abs(this.ctx.currentTime - n.t0 - SONGS.drive.drop) > 0.045) this.run('drive', n.s.buffer, SONGS.drive.drop, 0); }
  async play(scene, wait = 0) {
    if (this.music <= 0) return; const S = SONGS[scene], ask = this.ask = {}, late = performance.now(); this.stop(0.45); let b; try { b = await this.load((S.file || scene) + '.mp3'); } catch (e) { return; } if (ask !== this.ask) return;
    if (wait) wait = Math.max(0, wait - (performance.now() - late) / 1000); const at = S.drop === undefined ? S.begin : S.drop - wait; this.run(scene, b, Math.max(0, at), Math.max(0, -at));
  }
  // start a song from a spot in it, now or a moment from now
  run(id, b, from, delay) { const S = SONGS[id], x = this.ctx, s = x.createBufferSource(), g = x.createGain(), t = x.currentTime + 0.01 + delay; this.stop(0.03); s.buffer = b; s.loop = true; s.loopStart = S.start; s.loopEnd = S.start + S.seconds; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(S.level, t + 0.008); s.connect(g).connect(this.song); s.start(t, from); this.now = { s, g, id, t0: t - from }; }
  stop(fade) { const n = this.now; this.now = null; if (!n) return; const t = this.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, fade / 3); n.s.stop(t + fade * 1.6); }
  quiet(k) { if (k === this.duck) return; this.duck = k; if (this.ctx) this.song.gain.setTargetAtTime(this.music * k, this.ctx.currentTime, 0.15); } // turn the song down under a jingle
  fx(n) { this.last = n; if (!this.ctx || !this.fxs || this.ctx.state !== 'running') return; const [a, l] = FX[n], s = this.ctx.createBufferSource(); s.buffer = this.fxs; s.connect(this.short); s.start(0, a, l); }
  // the short win tune when you finish a road
  async jingle() { this.last = 'finish'; if (!this.ctx || this.music <= 0) { this.fx('medal'); return; } try { const b = await this.load('finish.mp3'), s = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = SONGS.finish.level * Math.min(1, this.music * 1.6); s.buffer = b; s.connect(g).connect(this.ctx.destination); this.quiet(0.12); s.onended = () => this.quiet(1); s.start(); } catch (e) {} }
  hide(on) { if (!this.ctx) return; if (on) { const p = this.ctx.suspend(); if (p && p.catch) p.catch(() => {}); } else this.wake(); }
}
