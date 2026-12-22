// La montagne : forme de la paroi, pièges et refuges, tout sort de la graine.
import { bruit, fbm, tirage, hacher, borne, mel, doux } from './hasard.js';

export const ETAGE = 100, SOMMET = 500, TRANCHE = 20;
export const BIOMES = [
  { nom: 'Les Sapins',     seuil: .80, demi: 5.6, corniches: 3, verglas: 0,   friable: 0,   glacons: 0, boucs: .15, vent: 0 },
  { nom: 'La Cascade',     seuil: .73, demi: 5.0, corniches: 2, verglas: .30, friable: 0,   glacons: 1.4, boucs: .10, vent: 0 },
  { nom: 'La Tempête',     seuil: .70, demi: 4.9, corniches: 2, verglas: .12, friable: .30, glacons: .6, boucs: .60, vent: 1 },
  { nom: 'Les Cristaux',   seuil: .65, demi: 4.5, corniches: 1.6, verglas: .22, friable: .22, glacons: 1.4, boucs: .20, vent: 0 },
  { nom: 'Au-dessus',      seuil: .63, demi: 4.3, corniches: 1.4, verglas: .26, friable: .28, glacons: 1, boucs: .45, vent: .7 },
  { nom: 'Le Ciel',        seuil: .60, demi: 4.3, corniches: 1.2, verglas: .25, friable: .30, glacons: 1.2, boucs: .5, vent: .5 },
];
export const REFUGES = ['Le Départ', 'Refuge du Sapin Tordu', 'Refuge de la Goutte au Nez', 'Refuge du Bouc Énervé', 'Refuge des Doigts Bleus', 'Le Sommet'];

export const nomRefuge = r => REFUGES[r] || 'Nuage ' + (r - 5);

export class Monde {
  constructor(graine) {
    this.graine = graine | 0; this.tranches = new Map();
  }
  biome(y) { return borne(Math.floor(y / ETAGE), 0, BIOMES.length - 1); }
  // valeurs fondues sur 16 m entre deux étages
  param(y, cle) {
    const b = this.biome(y), bas = y - b * ETAGE;
    const v = BIOMES[b][cle];
    if (b > 0 && bas < 16) return mel(BIOMES[b - 1][cle], v, doux(0, 16, bas));
    return v;
  }
  centre(y) { const s = this.graine; const a = borne(y / 40, 0, 1); return a * ((bruit(0.5, y * .035, s + 5) - .5) * 7 + (bruit(3.5, y * .11, s + 6) - .5) * 2.2); }
  demi(y) { return this.param(y, 'demi') + (bruit(9.5, y * .09, this.graine + 7) - .5) * 2.6 + (y < 10 ? (10 - y) * .5 : 0); }
  arete(y) { return this.centre(y) + (bruit(21.5, y * .055, this.graine + 13) - .5) * 5.2 * borne(y / 30, 0, 1); }
  // > 0 : il y a de la paroi (valeur ≈ distance au bord)
  champ(x, y) {
    const c = this.centre(y);
    const f1 = this.demi(y) - Math.abs(x - c) + (bruit(x * .5, y * .5, this.graine + 8) - .5) * 1.1;
    const n = fbm(x * .19 + 40, y * .15, this.graine + 9, 2);
    let f = Math.min(f1, (this.param(y, 'seuil') - .06 - n) * 11);
    // arête continue : garantit une voie, avec des coupures courtes qui s'élargissent en altitude
    const kc = Math.floor(y / 15), hc = borne(y / 500, 0, 1), large = 1.55 - borne(y / 500, 0, 1) * .45;
    const fa = Math.min(large - Math.abs(x - this.arete(y)) + (bruit(x * .7, y * .7, this.graine + 15) - .5) * .7, (Math.abs(y - (kc + .25 + hacher(kc, 1, this.graine + 14) * .5) * 15) - (y < 60 ? 0 : 1 + hc * .8 * hacher(kc, 2, this.graine))) * 1.3 + (y < 60 ? 9 : 0));
    f = Math.max(f, fa);
    const r = Math.round(y / ETAGE) * ETAGE, dy = y - r;               // socle plein sous chaque refuge
    if (dy > -6 && dy < 7) {
      const cr = this.centre(r), s = Math.min(5.4 - Math.abs(x - cr), dy < 0 ? (dy + 5) * 1.2 : (6 - dy) * 1.2) + (bruit(x * .6, y * .6, this.graine + 12) - .5) * .8;
      f = Math.max(f, s);
    }
    return f;
  }
  // marges signées : > 0 dans la zone, continues pour un contour net à l'écran
  zone(x, y, cle, fx, fy, ox, g) {
    const p = this.param(y, cle); if (p <= .02) return -1; const r = Math.round(y / ETAGE) * ETAGE;
    return Math.min(bruit(x * fx + ox, y * fy, this.graine + g) - (1 - p * .92), (Math.abs(x - this.arete(y)) - .75) * .25, (y - r > 0 ? y - r - 7 : r - 5 - y) * .12);
  }
  verglasV(x, y) { return this.zone(x, y, 'verglas', .33, .26, 90, 21); }
  friableV(x, y) { return Math.min(this.zone(x, y, 'friable', .36, .30, 190, 23), -this.verglasV(x, y)); }
  verglas(x, y) { return this.verglasV(x, y) > 0; }
  friable(x, y) { return this.friableV(x, y) > 0; }
  presRefuge(y) { const r = Math.round(y / ETAGE) * ETAGE; return y > r - 5 && y < r + 7; }
  vent(y, t) {
    const f = this.param(y, 'vent'); if (f <= .02 || this.presRefuge(y)) return 0;
    const cyc = 8, k = Math.floor(t / cyc), u = t - k * cyc;
    if (u < 4.6) return 0;
    const sens = hacher(k, 3, this.graine) < .5 ? -1 : 1;
    return sens * f * 11 * doux(4.6, 5.4, u) * (1 - doux(7.2, 8, u));
  }
  // annonce du vent : 0 rien, ±1 souffle bientôt ou en cours
  ventAnnonce(y, t) { return this.vent(y, t + 1.1) || this.vent(y, t); }

  tranche(k) {
    let T = this.tranches.get(k); if (T) return T;
    const h = tirage(this.graine * 31 + k * 7919 + 17), y0 = k * TRANCHE, B = BIOMES[this.biome(y0 + 1)];
    T = { k, y0, corniches: [], glacons: [], boucs: [], objets: [], sapins: [] };
    if (k % (ETAGE / TRANCHE) === 0 && y0 >= 0) {
      const c = this.centre(y0); T.corniches.push({ id: k + 'r', x: c, y: y0, w: y0 === 0 ? 9 : 4.6, refuge: y0 / ETAGE });
    }
    let nb = Math.floor(B.corniches + h());
    for (let e = 0; e < 14 && nb > 0; e++) {
      const y = y0 + 4 + h() * 15, x = this.centre(y) + (h() - .5) * this.demi(y) * 1.7, w = .95 + h() * .85;
      if (this.presRefuge(y) || this.champ(x, y) < .7 || T.corniches.some(c => Math.abs(c.y - y) < 4.2)) continue;
      const c = { id: k + 'c' + nb, x, y, w }; T.corniches.push(c); nb--;
      if (h() < B.boucs) T.boucs.push({ id: k + 'b' + nb, x: x + (h() - .5) * w * .6, y, c });
      else if (h() < .8 && B === BIOMES[0]) T.sapins.push({ x: x + (h() < .5 ? -1 : 1) * w * .62, y, e: .55 + h() * .35 });
    }
    let g = Math.floor(B.glacons + h());
    for (let e = 0; e < 24 && g > 0; e++) {
      const y = y0 + h() * 20, x = this.centre(y) + (h() - .5) * this.demi(y) * 1.6;
      if (this.presRefuge(y) || this.champ(x, y) < .25 || this.champ(x, y) > 1.6) continue;
      T.glacons.push({ id: k + 'g' + g, x, y, e: .8 + h() * .5 }); g--;
    }
    const nf = 1 + (h() < .6 ? 1 : 0);
    for (let i = 0; i < nf; i++) for (let e = 0; e < 8; e++) {
      const y = y0 + 3 + h() * 16, x = this.centre(y) + (h() - .5) * this.demi(y) * 2.1;
      if (this.presRefuge(y) || T.objets.some(o => Math.abs(o.y - y) < 3)) continue;
      T.objets.push({ id: k + 'e' + i, type: 'edelweiss', x, y }); break;
    }
    if (k > 1 && h() < .34) for (let e = 0; e < 10; e++) {
      const y = y0 + 3 + h() * 15, x = this.centre(y) + (h() - .5) * this.demi(y) * 1.5;
      if (this.presRefuge(y) || this.champ(x, y) < .4) continue;
      T.objets.push({ id: k + 't', type: 'thermos', x, y }); break;
    }
    this.tranches.set(k, T); return T;
  }
  *autour(y, bas = 24, haut = 26) { for (let k = Math.max(0, Math.floor((y - bas) / TRANCHE)); k <= Math.floor((y + haut) / TRANCHE); k++) yield this.tranche(k); }
}
