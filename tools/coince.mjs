import { Partie } from '../web/js/partie.js'; import { Robot } from '../web/js/robot.js';
for (let s = 0; s < 12; s++) { const p = new Partie({ graine: 1000 + s, n: 2 }); const rs = p.g.map((_, i) => new Robot(i, { adresse: .9, graine: s + 1 }));
  let y = 0, t = 0, l = []; while (!p.fini && !p.gagne && p.t < 1200) { for (const r of rs) r.jouer(p); p.avancer(); if (p.maxY > y + 2) { if (p.t - t > 8) l.push(`${y.toFixed(0)}m:${(p.t - t).toFixed(0)}s`); y = p.maxY; t = p.t; } }
  console.log(1000 + s, 'fin', p.altitude, p.fini?.raison, 'dernier progrès il y a', (p.t - t).toFixed(1), 's | blocages', l.join(' '), '| pos', p.g.map(a => a.x.toFixed(1) + ',' + a.y.toFixed(1)).join(' ')); }
