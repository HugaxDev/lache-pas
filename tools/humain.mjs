import { Partie } from '../web/js/partie.js'; import { Robot } from '../web/js/robot.js';
for (const n of [2, 3, 4]) for (const [ad, l, nom] of [[0, 1.3, 'première partie'], [.2, .8, 'ça vient'], [.45, .45, 'habitué'], [.7, .2, 'bon']]) {
  const A = [], T = [], V = []; for (let s = 0; s < 40; s++) { const p = new Partie({ graine: 50 + s, n }); const rs = p.g.map((_, i) => new Robot(i, { adresse: ad, lenteur: l, graine: s + 1 })); while (!p.fini && !p.gagne && p.t < 1500) { for (const r of rs) r.jouer(p); p.avancer(); p.evts.length = 0; } A.push(p.altitude); T.push(p.t); }
  A.sort((a, b) => a - b); T.sort((a, b) => a - b); console.log(n, nom.padEnd(16), 'altitude', A[4], A[20], A[35], ' durée', T[4].toFixed(0), T[20].toFixed(0), T[35].toFixed(0)); }
