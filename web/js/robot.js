// Un grimpeur automatique : sert de compagnon, de démonstration sur l'écran titre et de testeur.
import { R } from './partie.js';
import { tirage, borne } from './hasard.js';
export class Robot {
  constructor(i, { adresse = .85, graine = 1, lenteur = 0 } = {}) { this.i = i; this.l = lenteur; this.a = adresse; this.h = tirage(graine * 97 + i * 13); this.mode = 'tenir'; this.t0 = 0; this.attente = .3; }
  // cherche une prise à atteindre depuis (x,y)
  viser(p, a) {
    const m = p.monde, vs = p.voisins(a.i), base = vs.length ? Math.max(...vs.map(v => v.y)) : a.y; let mieux = null, note = -1e9;
    for (let k = 0; k < 46; k++) {
      const x = a.x + (this.h() - .5) * 9, y = a.y + 1.2 + this.h() * 5.6;
      if (m.champ(x, y + R.main) < .45 || !p.peutTenir(x, y)) continue;
      if (vs.some(v => Math.hypot(v.x - x, v.y - y) > R.repos + .9)) continue;
      let s = y - a.y - Math.abs(x - m.centre(y)) * .25 - Math.abs(x - a.x) * .3; if (m.verglas(x, y + R.main)) s -= 2.5; if (m.friable(x, y + R.main)) s -= 1.5;
      for (const T of m.autour(y, 14, 14)) { for (const g of T.glacons) if (!p.tombes.has(g.id) && Math.abs(g.x - x) < 1.3 && g.y > y) s -= 1.2; for (const b of T.boucs) if (Math.hypot(b.x - x, b.y - y) < 1.8) s -= 2; for (const c of T.corniches) if (Math.abs(c.x - x) < c.w && c.y < y - .5 && c.y > y - 3) s += .8; }
      if (s > note) { note = s; mieux = { x, y }; }
    }
    return mieux;
  }
  jouer(p) {
    const a = p.g[this.i], t = p.t; if (a.fige) return p.commande(this.i, false);
    const vs = p.voisins(this.i), err = 1 - this.a;
    if (a.etat === 'libre') {
      if (this.mode === 'vol') {
        const attendu = this.cible && (a.vy < 1.2 + (this.h() - .5) * err * 12) && Math.abs(a.x - this.cible.x) < 1.6; const tard = a.vy < -2.5 - this.h() * err * 8;
        if ((attendu || tard) && p.peutTenir(a.x, a.y) && t - a.depuis > .15) { this.mode = 'tenir'; this.t0 = t; this.attente = .12 + this.l * (.5 + this.h()) + this.h() * (.25 + err * 1.2); return p.commande(this.i, true); }
        return p.commande(this.i, false);
      }
      if (this.h() < .02 + this.a * .2 && p.peutTenir(a.x, a.y)) { this.mode = 'tenir'; this.t0 = t; this.attente = .15 + this.l + this.h() * .3; return p.commande(this.i, true); }
      return p.commande(this.i, false);
    }
    if (this.mode === 'vol') { this.mode = 'tenir'; this.t0 = t; this.attente = .15; }
    if (this.mode === 'tenir') {
      p.commande(this.i, true, 0, 0);
      const appuis = p.g.filter(b => b !== a && p.tient(b) && b.force > .25), seul = p.g.length === 1 || p.g.every(b => b === a || b.fige);
      const plusBas = p.g.filter(b => !b.fige).sort((u, v) => u.y - v.y)[0]; const enVol = p.g.some(b => b !== a && !b.fige && !p.tient(b));
      const presse = (a.friable && a.friable - t < .7) || a.force < .3 || a.glisse;
      if (t - this.t0 > this.attente && (seul || (!enVol && appuis.length && (plusBas === a || presse || (p.g.length > 2 && this.h() < .012))))) {
        const c = this.viser(p, a); if (c) { this.cible = c; this.mode = 'tirer'; this.t0 = t; this.duree = .22 + this.h() * .2 + err * .3; }
        else if (a.etat === 'prise' && (presse || this.h() < .03)) { this.cible = { x: a.x + (this.h() - .5) * 5, y: a.y + 4 }; this.mode = 'tirer'; this.t0 = t; this.duree = .2; }
      }
      return;
    }
    if (this.mode === 'tirer') {
      const c = this.cible, h = Math.max(.8, c.y - a.y + .35), vy = Math.sqrt(2 * R.g * h) * 1.03, T = vy / R.g, vx = (c.x - a.x) / T; let v = Math.hypot(vx, vy);
      const m = borne((v / R.elan - .42) / .58, .2, 1) * (1 + (this.h() - .5) * err * .02), u = borne((t - this.t0) / this.duree, 0, 1), e = (this.e ??= (this.h() - .5)) * err * .7;
      const cx = -vx / v, cy = -vy / v, co = Math.cos(e), si = Math.sin(e), dx = (cx * co - cy * si) * m, dy = (cx * si + cy * co) * m;
      if (u < 1) return p.commande(this.i, true, dx * u, dy * u);
      p.commande(this.i, true, dx, dy); a.dx = dx; a.dy = dy; p.commande(this.i, false); this.e = undefined; this.mode = 'vol'; return;
    }
  }
}
