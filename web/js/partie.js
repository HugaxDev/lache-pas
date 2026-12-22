// Les règles : grimpeurs, corde, brume, pièges et enquête. Aucun affichage ici, donc testable sans écran.
import { Monde, ETAGE, SOMMET } from './monde.js';
import { borne, doux, mel } from './hasard.js';

export const R = {
  g: 23, repos: 5.4, max: 7.4, raideur: 26, amorti: 2.6, elan: 17.6, main: .75,
  force: 9.5, charge: 2.1, reprise: .75, gel: 1.15, degel: 2.6, pas: 1 / 60,
};
const VITESSES = [.42, .85, 1.1, 1.3, 1.5, 1.8];

export class Partie {
  constructor({ graine, n, noms = [], depart = 0, facile = 1 }) {
    this.monde = new Monde(graine); this.graine = graine; this.t = 0; this.fini = null; this.gagne = false; this.facile = facile * [1, 1, 1, 1.12, 1.25][n];
    this.departY = depart * ETAGE; this.evts = []; this.journal = []; this.pris = new Set(); this.tombes = new Map(); this.casses = new Map(); this.boucsT = new Map();
    this.brume = this.departY - 17; this.pauseBrume = depart ? 7 : 9; this.refuge = depart; this.maxY = this.departY; this.fleurs = 0; this.suspect = null; this.hote = true;
    const c = this.monde.centre(this.departY);
    this.g = Array.from({ length: n }, (_, i) => ({
      i, nom: noms[i] || 'Grimpeur ' + (i + 1), x: c + (i - (n - 1) / 2) * 2.1, y: this.departY + .95, vx: 0, vy: 0,
      etat: 'pose', bas: false, dx: 0, dy: 0, force: 1, gel: 0, fige: false, sonne: 0, chaud: 0, depuis: 0, distant: false, tBas: 0,
      stats: { lances: 0, tenu: 0, sauve: 0, gels: 0, lache: 0, rate: 0, boucs: 0, traine: 0, fleurs: 0 },
    }));
  }
  get haut() { return Math.max(...this.g.map(a => a.y)); }
  get altitude() { return Math.max(0, Math.floor(this.maxY)); }
  dire(k, o = {}) { const e = { k, t: this.t, ...o }; this.evts.push(e); this.journal.push(e); if (this.journal.length > 400) this.journal.splice(0, 100); return e; }
  voisins(i) { const r = []; if (i > 0) r.push(this.g[i - 1]); if (i < this.g.length - 1) r.push(this.g[i + 1]); return r; }
  tient(a) { return a.etat === 'prise' || a.etat === 'pose'; }
  pendus(a) { return this.g.filter(b => b !== a && !this.tient(b) && b.y < a.y - 1 && this.relie(a, b)); }
  relie(a, b) { // b est-il suspendu à a, sans autre appui entre les deux ?
    const p = a.i < b.i ? 1 : -1; for (let k = a.i + p; k !== b.i; k += p) if (this.tient(this.g[k])) return false; return true;
  }
  peutTenir(x, y) {
    if (this.monde.champ(x, y + R.main) < .12) return false;
    const c = this.casses.get(this.cle(x, y)); return !(c && c > this.t);
  }
  cle(x, y) { return Math.round(x / 1.6) + ':' + Math.round((y + R.main) / 1.6); }

  commande(i, bas, dx = 0, dy = 0) { const a = this.g[i]; if (!a) return; a.cBas = bas; if (bas) { a.dx = dx; a.dy = dy; } }

  avancer() {
    if (this.fini) return; const dt = R.pas; this.t += dt;
    for (const a of this.g) if (!a.distant) this.piloter(a, dt);
    for (const a of this.g) this.bouger(a, dt);
    for (let k = 0; k < 2; k++) this.cordes(dt / 2);
    for (const a of this.g) { if (!a.distant) this.poser(a); a.py = a.y; }
    this.pieges(dt); this.froid(dt); this.enquete(dt);
  }
  accrocher(a) {
    a.etat = 'prise'; a.gx = a.x; a.gy = a.y; a.depuis = this.t; a.dx = a.dy = 0; a.vChoc = Math.hypot(a.vx, a.vy);
    a.glisse = this.monde.verglas(a.x, a.y + R.main); a.friable = this.monde.friable(a.x, a.y + R.main) ? this.t + 1.5 : 0;
    const sauve = this.voisins(a.i).some(b => !this.tient(b) && b.vy < -5 && b.y < a.y) && this.g.every(b => b === a || !this.tient(b));
    if (sauve) a.stats.sauve++;
    a.vx = a.vy = 0; this.dire('prise', { i: a.i, x: a.x, y: a.y, glisse: a.glisse, friable: !!a.friable, sauve, choc: a.vChoc });
  }
  decrocher(a, raison, vx = 0, vy = 0) {
    const pend = this.pendus(a).map(b => b.i), etait = this.tient(a); a.etat = 'libre'; a.vx = vx; a.vy = vy; a.glisse = false; a.friable = 0;
    const e = this.dire(raison, { i: a.i, x: a.x, y: a.y, vx, vy, pend, tenu: this.t - a.depuis }); a.depuis = this.t; a.raison = raison;
    if (etait && !this.g.some(b => this.tient(b))) this.suspect = e;
    if (raison === 'lache') a.stats.lache++;
    return e;
  }
  piloter(a, dt) {
    if (a.sonne > 0) a.sonne -= dt; if (a.chaud > 0) a.chaud -= dt;
    const presse = a.cBas && !a.bas, relache = !a.cBas && a.bas; a.bas = !!a.cBas;
    if (presse) a.tBas = this.t;
    if (a.fige || a.sonne > 0) return;
    if (relache && this.tient(a)) {
      const m = Math.min(1, Math.hypot(a.dx, a.dy));
      if (m > .16) {
        const v = R.elan * (.42 + .58 * m) * (a.glisse ? .8 : 1), n = Math.hypot(a.dx, a.dy);
        const ux = -a.dx / n, uy = -a.dy / n;
        if (a.etat === 'pose' && uy < .1) return;
        a.stats.lances++; this.decrocher(a, 'lance', ux * v, uy * v); if (this.suspect && this.suspect.i === a.i) this.suspect.puissance = m;
      } else if (a.etat === 'prise') this.decrocher(a, 'lache');
      a.dx = a.dy = 0; return;
    }
    if (a.bas && a.etat === 'libre' && this.t - a.depuis > .09) {
      if (this.peutTenir(a.x, a.y)) this.accrocher(a);
      else if (presse) { a.stats.rate++; this.dire('vide', { i: a.i, x: a.x, y: a.y }); }
    }
  }
  bouger(a, dt) {
    if (a.etat === 'pose') { a.force = Math.min(1, a.force + dt * 1.6); return; }
    if (a.etat === 'prise') {
      if (a.distant) return;
      const pend = this.pendus(a).length; if (pend) a.stats.tenu += dt;
      if (a.chaud <= 0) a.force -= dt / (R.force * (this.monde.biome(a.y) >= 4 ? .8 : 1)) * (pend ? R.charge : 1) / this.facile;
      if (a.glisse) { a.y -= 2.3 * dt; if (!this.peutTenir(a.x, a.y)) return void this.decrocher(a, 'glisse'); if (!this.monde.verglas(a.x, a.y + R.main)) a.glisse = false; }
      if (a.friable && this.t > a.friable) { const c = this.cle(a.x, a.y); this.casses.set(c, this.t + 9); this.dire('casse', { i: a.i, x: a.x, y: a.y, c }); return void this.decrocher(a, 'friable'); }
      if (a.force <= 0) { a.force = 0; a.sonne = .35; this.decrocher(a, 'fatigue'); }
      return;
    }
    a.force = Math.min(1, a.force + dt * R.reprise);
    const grav = R.g * (a.y > SOMMET + 20 ? mel(1, .55, doux(SOMMET + 20, SOMMET + 260, a.y)) : 1);
    a.vy -= grav * dt; a.vx += this.monde.vent(a.y, this.t) * dt;
    const f = 1 - .35 * dt; a.vx *= f; a.vy *= f; a.vy = Math.max(a.vy, -26);
    a.x += a.vx * dt; a.y += a.vy * dt;
  }
  masse(a) { return this.tient(a) ? 0 : 1 / (a.fige ? .55 : 1); } // inverse de la masse ; 0 = ancré
  cordes(dt) {
    for (let i = 0; i < this.g.length - 1; i++) {
      const a = this.g[i], b = this.g[i + 1], wa = a.distant ? 0 : this.masse(a), wb = b.distant ? 0 : this.masse(b);
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, ux = dx / d, uy = dy / d;
      if (d <= R.repos) continue;
      const vr = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy, F = Math.max(0, R.raideur * (d - R.repos) + R.amorti * vr);
      a.vx += ux * F * wa * dt; a.vy += uy * F * wa * dt; b.vx -= ux * F * wb * dt; b.vy -= uy * F * wb * dt;
      const w = wa + wb; if (d > R.max && w > 0) {
        const ex = d - R.max; a.x += ux * ex * wa / w; a.y += uy * ex * wa / w; b.x -= ux * ex * wb / w; b.y -= uy * ex * wb / w;
        if (vr > 0) { const j = vr / w * .9; a.vx += ux * j * wa; a.vy += uy * j * wa; b.vx -= ux * j * wb; b.vy -= uy * j * wb; }
        if (vr > 9) this.dire('tendue', { i, v: vr });
      }
      // un ancrage trop loin (glissade ou réseau) : la corde arrache la prise
      if (w === 0 && d > R.max + 1.4 && !a.distant && !b.distant) { const s = a.etat === 'prise' ? a : b.etat === 'prise' ? b : null; if (s) this.decrocher(s, 'arrache'); }
    }
  }
  poser(a) {
    if (a.etat === 'pose') { if (a.bas || a.fige) { /* accroupi */ } a.vx = a.vy = 0; return; }
    if (a.etat !== 'libre' || a.vy > 0) return; const pied = a.y - .95, avant = (a.py ?? a.y) - .95;
    for (const T of this.monde.autour(a.y, 4, 2)) for (const c of T.corniches)
      if (Math.abs(a.x - c.x) < c.w && pied <= c.y && avant >= c.y - .05) {
        const dur = -a.vy; a.y = c.y + .95; a.etat = 'pose'; a.depuis = this.t; a.vx = a.vy = 0; a.corniche = c; this.dire('pose', { i: a.i, x: a.x, y: c.y, dur });
        if (c.refuge > this.refuge) this.atteindre(c.refuge); else if (c.refuge) this.reposRefuge = this.t; return;
      }
  }
  atteindre(r) {
    this.refuge = r; const y = r * ETAGE; for (const a of this.g) if (!a.distant) { a.gel = 0; a.fige = false; a.force = 1; }
    this.brume = Math.min(this.brume, y - 24); this.pauseBrume = 6; this.dire('refuge', { r });
    if (y === SOMMET) { this.gagne = true; this.dire('sommet', {}); }
  }
  pieges(dt) {
    const m = this.monde;
    for (const T of m.autour(this.haut, 26, 14)) {
      for (const s of T.glacons) {
        let q = this.tombes.get(s.id);
        if (!q) { for (const a of this.g) if (!a.fige && Math.abs(a.x - s.x) < 1.15 && a.y < s.y - 1.2 && a.y > s.y - 11) { q = { t: this.t, y: s.y, vy: 0 }; this.tombes.set(s.id, q); this.dire('craque', { x: s.x, y: s.y, id: s.id }); break; } }
        else if (!q.mort && this.t - q.t > .75) {
          q.vy -= 26 * dt; q.y += q.vy * dt; if (q.y < s.y - 30) q.mort = 1;
          for (const a of this.g) if (!a.distant && !q.mort && Math.abs(a.x - s.x) < .75 && Math.abs(a.y + .5 - q.y) < 1) {
            q.mort = 1; a.sonne = .8; if (this.tient(a)) this.decrocher(a, 'glacon', 0, -3); else { a.vy = Math.min(a.vy, -3); } this.dire('brise', { i: a.i, x: s.x, y: q.y, id: s.id });
          }
        }
      }
      for (const b of T.boucs) for (const a of this.g) if (!a.distant && !a.fige && Math.abs(a.x - b.x) < 1.35 && Math.abs(a.y - .6 - b.y) < 1.2) {
        const q = this.boucsT.get(b.id) || {}; if (q.fin > this.t) continue;
        if (!q.t || this.t - q.vu > .3) { q.t = this.t; q.fin = 0; } q.vu = this.t; this.boucsT.set(b.id, q);
        if (this.t - q.t > .55) {
          const s = a.x >= b.x ? 1 : -1; a.stats.boucs++; a.sonne = .3; this.decrocher(a, 'bouc', s * 5.5, 14.5); this.dire('charge', { i: a.i, x: b.x, y: b.y, id: b.id, s }); q.fin = this.t + 2.5; q.t = 0; q.s = s; q.coup = this.t;
        }
      }
      for (const o of T.objets) if (!this.pris.has(o.id)) for (const a of this.g) if (!a.distant && !a.fige && Math.hypot(a.x - o.x, a.y + .2 - o.y) < 1.5) { this.ramasser(o, a.i); break; }
    }
  }
  ramasser(o, i) {
    if (this.pris.has(o.id)) return; this.pris.add(o.id);
    if (o.type === 'edelweiss') { this.fleurs++; this.g[i].stats.fleurs++; } else { for (const a of this.g) if (!a.distant) { a.chaud = 8; a.force = 1; a.gel = 0; a.fige = false; } if (this.hote) { this.pauseBrume = Math.max(this.pauseBrume, 2.5); } }
    this.dire('objet', { i, id: o.id, type: o.type, x: o.x, y: o.y });
  }
  froid(dt) {
    for (const a of this.g) if (this.tient(a) && !a.fige && a.y > (this.refuge + 1) * ETAGE + 1 && a.y < (this.refuge + 1) * ETAGE + 60) { this.atteindre(this.refuge + 1); break; }
    this.maxY = Math.max(this.maxY, ...this.g.filter(a => this.tient(a)).map(a => a.y - .95));
    if (this.hote) {
      if (this.pauseBrume > 0) this.pauseBrume -= dt; else {
        const b = this.monde.biome(this.maxY), u = borne((this.maxY - b * ETAGE) / ETAGE, 0, 1), v = mel(VITESSES[b], VITESSES[Math.min(5, b + 1)], u) + Math.max(0, this.maxY - 600) * .0012;
        const ecart = this.haut - this.brume; this.brume += dt * (v / this.facile + Math.max(0, ecart - 24) * .28);
      }
    }
    const moy = this.g.reduce((s, a) => s + a.y, 0) / this.g.length;
    for (const a of this.g) {
      if (a.y < moy - .4) a.stats.traine += dt; if (a.distant) continue;
      if (a.y < this.brume - .4 && a.chaud <= 0) { a.gel += dt / R.gel; if (a.gel >= 1 && !a.fige) { a.fige = true; a.gel = 1; a.stats.gels++; if (this.tient(a)) this.decrocher(a, 'gele'); this.dire('fige', { i: a.i, x: a.x, y: a.y }); } a.gel = Math.min(1, a.gel); }
      else if (a.gel > 0) { a.gel = Math.max(0, a.gel - dt / R.degel); if (a.fige && a.gel === 0) { a.fige = false; this.dire('degele', { i: a.i, x: a.x, y: a.y }); } }
    }
  }
  enquete(dt) {
    if (this.g.some(b => this.tient(b))) { this.suspect = null; }
    if (!this.hote) return;
    if (this.g.every(a => a.fige || a.y < this.brume - 9)) this.terminer();
  }
  terminer() {
    // le journal remonte jusqu'au dernier moment où quelqu'un tenait encore
    let e = null; const lach = new Set(['lance', 'lache', 'fatigue', 'glisse', 'friable', 'glacon', 'bouc', 'gele', 'arrache']);
    e = this.suspect; if (!e) for (let k = this.journal.length - 1; k >= 0; k--) if (lach.has(this.journal[k].k)) { e = this.journal[k]; break; }
    let i = e ? e.i : 0, raison = e ? e.k : 'lent';
    if (raison === 'gele') { const l = [...this.g].sort((a, b) => b.stats.traine - a.stats.traine)[0]; i = l.i; raison = 'lent'; }
    const autres = this.g.filter(a => a.i !== i), avant = this.journal.filter(j => e && j.t <= e.t && j.i !== i && lach.has(j.k)).pop();
    this.fini = { t: this.t, quand: e ? e.t : this.t, i, raison, puissance: e?.puissance, pend: e?.pend || [], complice: avant && e.t - avant.t < 2.2 ? { i: avant.i, k: avant.k } : null, altitude: this.altitude, fleurs: this.fleurs, stats: this.g.map(a => ({ ...a.stats })) };
    this.dire('fin', {});
  }
}
