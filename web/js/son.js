// Son : musique en pistes qui montent avec le danger, bruitages et voix.
const BASE = new URL('../audio/', import.meta.url).href;
export class Son {
  constructor() { this.ctx = null; this.muet = false; try { this.muet = localStorage.getItem('lp-muet') === '1'; } catch { } this.b = {}; this.niv = { nappe: 0, arpege: 0, basse: 0, batterie: 0, tension: 0 }; }
  async reveiller() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => { }); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C(); c.resume().catch(() => { });
    this.sortie = c.createGain(); this.sortie.gain.value = this.muet ? 0 : 1; const co = c.createDynamicsCompressor(); co.threshold.value = -12; co.ratio.value = 4; this.sortie.connect(co).connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = .62; this.filtre = c.createBiquadFilter(); this.filtre.type = 'lowpass'; this.filtre.frequency.value = 18000; this.mus.connect(this.filtre).connect(this.sortie); this.fx = c.createGain(); this.fx.gain.value = .9; this.fx.connect(this.sortie);
    try { this.infos = await (await fetch(BASE + 'pistes.json')).json(); } catch { return; }
    const ch = async n => { try { const a = await (await fetch(BASE + n + '.mp3')).arrayBuffer(); this.b[n] = await new Promise((o, k) => c.decodeAudioData(a, o, k)); } catch { } };
    const { pistes, fx, boucle, avance } = this.infos; await Promise.all(fx.map(ch)); await Promise.all(pistes.map(n => ch('m_' + n)));
    const t0 = c.currentTime + .12; this.pistes = {}; for (const n of pistes) { const buf = this.b['m_' + n]; if (!buf) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = avance; s.loopEnd = avance + boucle; g.gain.value = 0; s.connect(g).connect(this.mus); s.start(t0, avance); this.pistes[n] = g; } this.appliquer(1.5);
  }
  ambiance(o) { let d = 0; for (const k in o) if (Math.abs((this.niv[k] ?? 0) - o[k]) > .02) { this.niv[k] = o[k]; d = 1; } if (d) this.appliquer(.7); }
  appliquer(t) { if (!this.pistes) return; const n = this.ctx.currentTime; for (const k in this.pistes) { const g = this.pistes[k].gain; g.cancelScheduledValues(n); g.setTargetAtTime(this.niv[k] ?? 0, n, t / 3); } }
  ralenti(v) { if (this.filtre) this.filtre.frequency.setTargetAtTime(v ? 420 : 18000, this.ctx.currentTime, .12); }
  jouer(n, { v = 1, h = 1, pan = 0, alea = .06 } = {}) { const b = this.b[n]; if (!b || !this.ctx || this.muet) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = h * (1 + (Math.random() - .5) * 2 * alea); g.gain.value = v; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(this.fx); } else s.connect(g).connect(this.fx); s.start(); return s; }
  basculer() { this.muet = !this.muet; try { localStorage.setItem('lp-muet', this.muet ? '1' : '0'); } catch { } if (this.sortie) this.sortie.gain.setTargetAtTime(this.muet ? 0 : 1, this.ctx.currentTime, .05); return this.muet; }
}
