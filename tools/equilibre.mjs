import { Partie } from '../web/js/partie.js'; import { Robot } from '../web/js/robot.js';
const N = +process.argv[2] || 30;
for (const n of [2, 3, 4]) for (const ad of [.35, .6, .8, .95]) {
  const alts = [], temps = [], raisons = {}; let somm = 0;
  for (let s = 0; s < N; s++) {
    const p = new Partie({ graine: 1000 + s, n }); const rs = p.g.map((_, i) => new Robot(i, { adresse: ad, graine: s + 1 }));
    while (!p.fini && p.t < 1200 && !p.gagne) { for (const r of rs) r.jouer(p); p.avancer(); p.evts.length = 0; }
    alts.push(p.altitude); temps.push(p.t); if (p.gagne) somm++; else raisons[p.fini?.raison] = (raisons[p.fini?.raison] || 0) + 1;
  }
  alts.sort((a, b) => a - b); const moy = a => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`n=${n} adresse=${ad} altitude min ${alts[0]} médiane ${alts[N >> 1]} max ${alts[N - 1]} | sommet ${somm}/${N} | durée moy ${moy(temps).toFixed(0)}s | v=${(moy(alts) / moy(temps)).toFixed(2)} m/s`, JSON.stringify(raisons));
}
