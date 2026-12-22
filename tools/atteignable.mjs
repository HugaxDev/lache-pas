import { Monde } from '../web/js/monde.js'; import { R } from '../web/js/partie.js';
let bad = 0; const N = 60;
for (let s = 0; s < N; s++) {
  const m = new Monde(1000 + s), pas = .5, H = 620, ok = (i, j) => m.champ(i * pas, j * pas + R.main) > .3 && !m.verglas(i * pas, j * pas + R.main);
  const vu = new Set(), pile = []; for (let i = -16; i <= 16; i++) if (ok(i, 4)) { pile.push([i, 4]); vu.add(i + ':4'); } let haut = 0;
  while (pile.length) { const [i, j] = pile.pop(); if (j > haut) haut = j; if (haut * pas > H) break;
    for (let dj = 11; dj >= -4; dj--) for (let di = -7; di <= 7; di++) { const d = Math.hypot(di, dj) * pas; if (d > 5.4 || j + dj < 0) continue; const k = (i + di) + ':' + (j + dj); if (!vu.has(k) && ok(i + di, j + dj)) { vu.add(k); pile.push([i + di, j + dj]); } } }
  if (haut * pas < H) { bad++; console.log('graine', 1000 + s, 'bloquée à', haut * pas); }
}
console.log('bloquées', bad, '/', N);
