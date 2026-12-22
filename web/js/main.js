// Chef d'orchestre : écrans, doigts, parties, salons, enquête.
import { Partie, R } from './partie.js';
import { Robot } from './robot.js';
import { Vue } from './vue.js';
import { PERSOS } from './acteurs.js';
import { Son } from './son.js';
import { ETAGE, SOMMET, nomRefuge, BIOMES } from './monde.js';
import { borne, doux, mel } from './hasard.js';
import qrcode from '../vendor/qrcode.js';
import { ouvrirSalon, nouveauCode, codePropre, coder, decoder, estClaude } from './reseau.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const lire = (k, d) => { try { const v = localStorage.getItem('lp-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, garder = (k, v) => { try { localStorage.setItem('lp-' + k, JSON.stringify(v)); } catch { } };
const ADRESSE = 'https://jeu.hugax.fr/';
const JOUR = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) - 20453; // 1 = 1er janvier 2026
const graineDuJour = j => 7000 + j * 13; const dateDe = j => new Date((j + 20453) * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const son = new Son(), vue = new Vue($('#toile'));
let ecran = 'titre', partie = null, robots = [], mode = 'demo', persos = ['momo', 'zaza'], noms = [], locaux = [], histo = [], salon = null, reseau = null, jour = JOUR, defi = null, tuto = null, ralenti = 1, reste = 0, enquete = null, derniere = null, depart = 0, pause = false;
const record = () => lire('record', 0);

/* ---------- écrans ---------- */
function montrer(e) { ecran = e; document.body.dataset.ecran = e; $$('.ecran').forEach(x => x.classList.toggle('vu', x.id === 'e-' + e)); }
function toast(t, d = 2600) { const z = $('#toast'); z.textContent = t; z.classList.add('vu'); clearTimeout(toast.t); toast.t = setTimeout(() => z.classList.remove('vu'), d); }
function bandeau(gros, petit = '', d = 2400) { const b = $('#bandeau'); b.querySelector('b').textContent = gros; b.querySelector('span').textContent = petit; b.classList.remove('vu'); void b.offsetWidth; b.classList.add('vu'); clearTimeout(bandeau.t); bandeau.t = setTimeout(() => b.classList.remove('vu'), d); }
const vibrer = m => { try { navigator.vibrate?.(m); } catch { } };

/* ---------- lancement des parties ---------- */
function demo() {
  mode = 'demo'; quitterSalon(); const ks = Object.keys(PERSOS).slice(0, 4).sort(() => Math.random() - .5).slice(0, 2); const d = [0, 1, 4, 3][demo.n = ((demo.n ?? -1) + 1) % 4];
  partie = new Partie({ graine: graineDuJour(JOUR) + d, n: 2, depart: d }); partie.pauseBrume = 1e9; partie.demo = true; robots = [0, 1].map(i => new Robot(i, { adresse: .9, graine: Date.now() % 997, lenteur: .25 })); locaux = []; vue.monter(partie, ks); histo = []; tuto = null; ralenti = 1; enquete = null; etiquettes([]); $('#bulles').innerHTML = '';
}
function commencer({ m, ks, ns, loc, bots = [], dep = 0, graine, sansBrume }) {
  mode = m; persos = ks; noms = ns; locaux = loc; depart = dep; partie = new Partie({ graine: graine ?? graineDuJour(jour), n: ks.length, noms: ns, depart: dep, facile: m === 'pouces' ? 1.15 : 1 }); partie.g.forEach((a, i) => { a.distant = false; a.local = loc.includes(i); });
  robots = bots.map(i => new Robot(i, { adresse: .86, lenteur: .35, graine: Date.now() % 991 + i })); robots.forEach(r => r.guide = true); vue.monter(partie, ks); histo = []; enquete = null; ralenti = 1; reste = 0; pause = false; doigts.clear(); $('#bulles').innerHTML = '';
  tuto = !lire('tuto', false) && dep === 0 ? { e: 0, t: 0 } : null; if (tuto) partie.pauseBrume = 1e9;
  montrer('jeu'); document.body.dataset.zones = m === 'pouces' || m === 'meme' ? ks.length : 0; $('#zones').innerHTML = ''; if (m === 'pouces' || m === 'meme') { ks.forEach((k, i) => { const z = document.createElement('div'); z.className = 'zone z' + i; z.style.setProperty('--c', PERSOS[k].c); z.innerHTML = `<img alt="" src="assets/tete_${k}.webp"><b></b>`; z.querySelector('b').textContent = m === 'pouces' ? (i ? 'Pouce droit' : 'Pouce gauche') : ns[i]; $('#zones').append(z); }); setTimeout(() => $('#zones').classList.add('fondu'), 3200); $('#zones').classList.remove('fondu'); }
  etiquettes(m === 'ligne' ? ns : []); son.jouer('depart', { v: .55, alea: 0 }); const r = Math.round(partie.departY / ETAGE); if (!tuto) bandeau(r ? nomRefuge(r) : 'Montagne du ' + dateDe(jour), r ? r * ETAGE + ' m' : 'Sommet à 500 m'); $('#phrases').hidden = m !== 'ligne';
}
const NOMS_POUCES = ['Pouce gauche', 'Pouce droit'];
function rejouer(dep) {
  if (mode === 'ligne') { if (!reseau.hote()) return toast('C\'est ' + reseau.nomHote() + ' qui relance'); return reseau.lancer(dep); }
  commencer({ m: mode, ks: persos, ns: noms, loc: locaux, bots: robots.map(r => r.i), dep });
}

/* ---------- doigts ---------- */
const doigts = new Map(); // idDoigt -> {j,x0,y0,x,y}
function joueurDe(x, y) {
  if (!locaux.length) return -1; if (locaux.length === 1) return locaux[0]; const g = x < innerWidth / 2 ? 0 : 1, n = locaux.length; if (n === 2) return g; const h = y < innerHeight / 2; return n === 3 ? (h ? 2 : g) : g + (h ? 2 : 0);
}
const toile = $('#toile');
toile.addEventListener('pointerdown', e => {
  son.reveiller(); if (ecran !== 'jeu' || pause || enquete) return; e.preventDefault(); let j = joueurDe(e.clientX, e.clientY); if (j < 0) return;
  if ([...doigts.values()].some(d => d.j === j)) { const libre = locaux.length === 2 ? locaux.find(k => ![...doigts.values()].some(d => d.j === k)) : undefined; if (libre === undefined) return; j = libre; }
  doigts.set(e.pointerId, { j, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }); try { toile.setPointerCapture(e.pointerId); } catch { }
});
addEventListener('pointermove', e => { const d = doigts.get(e.pointerId); if (!d) return; d.x = e.clientX; d.y = e.clientY; const L = rayon() * 1.3, dx = d.x - d.x0, dy = d.y - d.y0, l = Math.hypot(dx, dy); if (l > L) { d.x0 = d.x - dx / l * L; d.y0 = d.y - dy / l * L; } }, { passive: true });
const fini = e => doigts.delete(e.pointerId); addEventListener('pointerup', fini); addEventListener('pointercancel', fini);
const rayon = () => borne(Math.min(innerWidth, innerHeight) * .2, 62, 105);
for (const t of ['touchstart', 'touchmove']) document.addEventListener(t, e => { if (ecran === 'jeu' && !e.target.closest('button,a,.panneau')) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(t, e => { if (!e.target.closest?.('input')) e.preventDefault(); }, { passive: false });
// clavier, pour essayer sur ordinateur : F et J tiennent, la souris vise
const touches = new Set(); addEventListener('keydown', e => { if (e.target.closest('input')) return; touches.add(e.code); if (e.code === 'Escape' && ecran === 'jeu') mettrePause(true); }); addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => { touches.clear(); doigts.clear(); });
function commandes() {
  const RA = rayon(); for (const j of locaux) { let d = null; for (const q of doigts.values()) if (q.j === j) d = q; const cl = locaux.length === 2 ? touches.has(j ? 'KeyJ' : 'KeyF') : touches.has('Space'); if (d) { let dx = (d.x - d.x0) / RA, dy = -(d.y - d.y0) / RA; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } partie.commande(j, true, dx, dy); } else partie.commande(j, cl, 0, cl && touches.has(j ? 'KeyK' : 'KeyD') ? -1 : 0); }
}

/* ---------- salon en ligne ---------- */
class Reseau {
  constructor(s) { this.s = s; this.ev = []; this.nev = 1; this.vus = new Map(); this.h = null; this.rejoint = Date.now(); this.tEnvoi = 0; this.sansHote = 0; s.auChange = (id, p) => this.recu(id, p); s.auLien = v => { $('#lien').hidden = v; }; this.publierFiche(); }
  publierFiche() { this.s.publier({ v: 1, n: lire('nom', 'Grimpeur'), c: lire('perso', 'momo') }); this.s.pousser(); }
  fiches() { const moi = { id: this.s.moi, p: this.s.etat, moi: true }; return [moi, ...this.s.autres()].filter(q => q.p.v === 1).sort((a, b) => a.id < b.id ? -1 : 1).slice(0, 4); }
  // en pleine partie, un téléphone muet depuis 4 s (verrouillé, sans réseau) ne compte plus comme présent
  frais(q) { return !(this.dernierH?.phase === 'jeu' && mode === 'ligne' && !this.spect && performance.now() - q.vu > 4000); }
  porteur() { let m = this.h ? { id: this.s.moi, h: this.h } : null; for (const q of this.s.autres()) if (q.p.h && this.frais(q) && (!m || q.p.h.ep > m.h.ep || (q.p.h.ep === m.h.ep && q.id < m.id))) m = { id: q.id, h: q.p.h }; return m; }
  hote() { return this.porteur()?.id === this.s.moi; }
  nomHote() { const p = this.porteur(); return p ? (this.fiches().find(f => f.id === p.id)?.p.n || 'l\'hôte') : 'l\'hôte'; }
  prendre(base) { this.h = { ep: (base?.ep || 0) + 1, phase: base?.phase || 'salon', run: base?.run || 0, jour: base?.jour ?? jour, ordre: base?.ordre?.slice() || [], orig: base?.orig || base?.ordre?.slice() || [], persos: base?.persos || [], noms: base?.noms || [], dep: base?.dep || 0, b: base?.b }; this.dernierH = this.h; this.pubH(); }
  pubH() { this.s.publier({ h: { ...this.h } }); this.s.pousser(); }
  lancer(dep = 0) {
    const f = this.fiches(); if (f.length < 2) return toast('Il faut au moins deux grimpeurs'); const prisP = new Set(), ps = f.map(q => { let c = PERSOS[q.p.c] ? q.p.c : 'momo'; if (prisP.has(c)) c = Object.keys(PERSOS).find(k => !prisP.has(k)); prisP.add(c); return c; });
    Object.assign(this.h, { phase: 'jeu', run: this.h.run + 1, ordre: f.map(q => q.id), orig: f.map(q => q.id), persos: ps, noms: f.map(q => (q.p.n || 'Grimpeur').slice(0, 12)), dep, jour, verdict: null, b: null, sommet: 0 }); this.pubH(); this.suivre(this.h);
  }
  suivre(h) { // applique l'état de l'hôte
    this.dernierH = h; if (h.phase === 'jeu' && h.run !== this.run) { this.run = h.run; jour = h.jour; const i = h.ordre.indexOf(this.s.moi); if (i < 0) { this.spect = true; return; } this.spect = false; this.ev = []; this.vus.clear(); this.s.publier({ S: {}, e: [], r: h.run }); commencer({ m: 'ligne', ks: h.persos, ns: h.noms, loc: [i], dep: h.dep }); this.moiI = i; this.ordre = h.ordre.slice(); this.proprio(); }
    if (partie && mode === 'ligne' && h.run === this.run && !this.spect) { if (h.ordre.join() !== this.ordre?.join()) { this.ordre = h.ordre.slice(); this.proprio(); } if (!this.hote()) { if (h.b != null) partie.brumeVoulue = h.b; if (h.verdict && !partie.fini) partie.fini = h.verdict; } }
  }
  proprio() { const hote = this.hote(); if (hote && !partie.hote) partie.pauseBrume = Math.min(partie.pauseBrume, 1); partie.hote = hote; partie.g.forEach((a, i) => { const mien = this.ordre[i] === this.s.moi, robot = this.ordre[i] === 'r'; a.distant = !(mien || (robot && hote)); a.local = mien; if (robot && hote && !robots.some(r => r.i === i)) { robots.push(new Robot(i, { adresse: .8, lenteur: .4 })); } }); robots = hote ? robots.filter(r => this.ordre[r.i] === 'r') : []; }
  recu(id, p) {
    if (p?.h) { const m = this.porteur(); if (m) { if (m.id !== this.s.moi) this.h = null; this.suivre(m.h); } }
    if (p && partie && mode === 'ligne' && p.r === this.run && p.S && !this.spect) {
      for (const k in p.S) { const a = partie.g[k]; if (a && a.distant && Array.isArray(p.S[k])) decoder(a, p.S[k], .05); }
      const vu = this.vus.get(id) || 0; let m = vu; for (const e of p.e || []) if (e[0] > vu) { m = Math.max(m, e[0]); this.evenement(e); } this.vus.set(id, m);
    }
    if (p?.ph && (this.ph ??= {})[id] !== p.ph[0]) { this.ph[id] = p.ph[0]; const i = this.ordre?.indexOf(id); if (ecran === 'jeu' && i >= 0) bulle(i, String(p.ph[1]).slice(0, 24), 1900); }
    if (ecran === 'salon') dessinerSalon();
  }
  evenement([, k, i, x, y, o]) { const e = { k, t: partie.t, i, x, y, ...(o || {}), distant: true }; if (k === 'objet') { partie.pris.add(e.id); if (e.type === 'edelweiss') partie.fleurs++; else { if (partie.hote) partie.pauseBrume = Math.max(partie.pauseBrume, 2.5); for (const a of partie.g) if (!a.distant) { a.chaud = 8; a.force = 1; a.gel = 0; a.fige = false; } } } if (k === 'casse') partie.casses.set(e.c, partie.t + 9); if (k === 'brise') { const q = partie.tombes.get(e.id); if (q) q.mort = 1; } if (k === 'charge') partie.boucsT.set(e.id, { fin: partie.t + 2.5, coup: partie.t, s: e.s }); partie.evts.push(e); partie.journal.push(e); if (['lance', 'lache', 'fatigue', 'glisse', 'friable', 'glacon', 'bouc', 'gele', 'arrache'].includes(k) && !partie.g.some(b => partie.tient(b))) partie.suspect = e; }
  noter(e) { if (e.distant || !partie.g[e.i] || partie.g[e.i].distant) return; if (!['prise', 'lance', 'lache', 'fatigue', 'glisse', 'friable', 'casse', 'glacon', 'brise', 'bouc', 'charge', 'gele', 'fige', 'degele', 'objet', 'vide', 'pose', 'arrache'].includes(e.k)) return; const { k, i, x, y, t, tenu, distant, ...o } = e; for (const q in o) if (typeof o[q] === 'number') o[q] = Math.round(o[q] * 100) / 100; if (tenu) o.tenu = Math.round(tenu * 10) / 10; this.ev.push([this.nev++, k, i, Math.round((x || 0) * 100) / 100, Math.round((y || 0) * 100) / 100, o]); while (this.ev.length > 7) this.ev.shift(); this.urgent = true; }
  battre(dt) {
    // hôte absent : le plus petit identifiant encore là reprend
    const p = this.porteur(), la = this.s.autres().filter(q => this.frais(q)); if (!p) { this.sansHote += dt; if (this.sansHote > 1.2 && !la.some(q => q.p.v === 1 && q.id < this.s.moi)) { this.prendre(this.dernierH); if (partie && mode === 'ligne') this.proprio(); if (ecran === 'salon') dessinerSalon(); } } else this.sansHote = 0;
    if (mode === 'ligne' && partie && !this.spect && this.ordre) {
      // un grimpeur sans nouvelles s'accroche là où il est ; il ne tire pas les autres dans le vide
      const vus = new Map(this.s.autres().map(q => [q.id, q.vu])), tt = performance.now(); this.ordre.forEach((id, i) => { const a = partie.g[i], de = id === 'r' ? p?.id : id; if (a?.distant && a.etat === 'libre' && !a.fige && tt - (vus.get(de) ?? -1e9) > 900) { a.etat = 'prise'; a.vx = a.vy = 0; } });
      if (this.hote()) { let ch = 0; const ici = new Set([this.s.moi, ...la.map(q => q.id)]); this.abs ??= {}; this.h.ordre.forEach((id, i) => { const o = this.h.orig[i]; if (id !== 'r' && !ici.has(id)) { this.abs[i] = (this.abs[i] || 0) + dt; if (this.abs[i] > 2.5 && this.h.phase === 'jeu') { this.h.ordre[i] = 'r'; ch = 1; toast((this.h.noms[i] || 'Un grimpeur') + ' ne répond plus. Un robot prend sa corde.'); } } else { this.abs[i] = 0; if (id === 'r' && o && ici.has(o)) { this.h.ordre[i] = o; ch = 1; toast((this.h.noms[i] || 'Un grimpeur') + ' est revenu.'); } } }); if (ch) { this.ordre = this.h.ordre.slice(); this.proprio(); this.pubH(); } if (partie.fini && !this.h.verdict && this.h.phase === 'jeu') { this.h.verdict = partie.fini; this.h.phase = 'verdict'; this.pubH(); } }
      this.tEnvoi -= dt; const vol = partie.g.some(a => !a.distant && a.etat === 'libre'), vise = partie.g.some(a => !a.distant && Math.hypot(a.dx || 0, a.dy || 0) > .05); if (this.urgent || this.tEnvoi <= 0) { const S = {}; partie.g.forEach((a, i) => { if (!a.distant) S[i] = coder(a); }); this.s.publier({ S, e: this.ev, r: this.run }); if (this.hote() && this.h.phase === 'jeu') { this.h.b = Math.round(partie.brume * 100) / 100; this.s.publier({ h: { ...this.h } }); } this.s.pousser(); this.urgent = false; this.tEnvoi = vol ? .055 : vise ? .09 : .22; }
    } else { this.tEnvoi -= dt; if (this.tEnvoi <= 0) { this.tEnvoi = 2; this.s.pousser(true); } }
  }
}
function dessinerQR(z, texte) { const q = qrcode(0, 'M'); q.addData(texte); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; z.innerHTML = `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges"><path fill="#fff" d="M-1-1h${n + 2}v${n + 2}h-${n + 2}z"/><path fill="#16204a" d="${d}"/></svg>`; }
async function entrerSalon(code, creer) {
  montrer('salon'); $('#code').textContent = code; dessinerQR($('#qr'), ADRESSE + '#salon-' + code); $('#salon-etat').textContent = 'Connexion…'; $('#cordee').innerHTML = ''; $('#go').hidden = true; quitterSalon();
  try { salon = await ouvrirSalon(code); } catch (e) { salon = null; montrer('ligne'); $('#ligne-info').textContent = e.message === 'plein' ? 'Cette cordée est déjà complète.' : 'Pas de réponse du serveur. Vérifie ta connexion et réessaie.'; return; }
  reseau = new Reseau(salon); if (creer) reseau.prendre(null); else setTimeout(() => { if (reseau && !reseau.porteur()) $('#salon-etat').textContent = 'Personne dans cette cordée pour l\'instant.'; }, 1800); if (!estClaude()) history.replaceState(null, '', location.pathname + '#salon-' + code); dessinerSalon();
}
function quitterSalon() { if (salon) { salon.quitter(); salon = null; } if (reseau) { reseau = null; if (location.hash.startsWith('#salon')) history.replaceState(null, '', location.pathname + location.search); } $('#lien').hidden = true; }
function dessinerSalon() {
  if (!reseau) return; const f = reseau.fiches(), h = reseau.porteur(), z = $('#cordee'); z.replaceChildren(); for (let i = 0; i < 4; i++) { const q = f[i], li = document.createElement('li'); if (q) { const c = PERSOS[q.p.c] ? q.p.c : 'momo'; li.style.setProperty('--c', PERSOS[c].c); const im = new Image(); im.src = `assets/tete_${c}.webp`; im.alt = ''; const b = document.createElement('b'); b.textContent = (q.p.n || 'Grimpeur').slice(0, 12); li.append(im, b); if (q.moi) { li.className = 'moi'; const s = document.createElement('span'); s.textContent = 'toi'; li.append(s); } else if (h && h.id === q.id) { const s = document.createElement('span'); s.textContent = 'chef'; li.append(s); } } else { li.className = 'vide'; const b = document.createElement('b'); b.textContent = 'Place libre'; li.append(b); } z.append(li); }
  const hote = reseau.hote(), enJeu = h?.h.phase === 'jeu' && h.h.run !== reseau.run; $('#go').hidden = !hote; $('#go').disabled = f.length < 2; $('#salon-etat').textContent = enJeu || reseau.spect ? 'Ils grimpent déjà. Tu pars avec eux au prochain départ.' : f.length < 2 ? 'Envoie le lien à tes amis. Jusqu\'à 4 grimpeurs.' : hote ? 'Tout le monde est encordé ? À toi de lancer.' : 'On attend que ' + reseau.nomHote() + ' lance.';
}

/* ---------- étiquettes et bulles ---------- */
function etiquettes(ns) { const z = $('#noms'); z.replaceChildren(); ns.forEach((n, i) => { const d = document.createElement('div'); d.textContent = n; d.style.setProperty('--c', PERSOS[persos[i]]?.c || '#fff'); z.append(d); }); }
function bulle(i, t, d = 900) { const z = $('#bulles'); [...z.children].forEach(b => { if (+b.dataset.i === i) b.remove(); }); const b = document.createElement('div'); b.dataset.i = i; b.textContent = t; b.style.setProperty('--c', PERSOS[vue.cles[i]].c); z.append(b); setTimeout(() => b.classList.add('fin'), d - 160); setTimeout(() => b.remove(), d); placerBulles(); }
function placerBulles() { const pl = (el, i, dy) => { const A = vue.acteurs[i]; if (!A) return; const p = vue.projeter(A.pos.x, A.pos.y + dy, A.pos.z); const x = borne(p.x, 46, innerWidth - 46), y = borne(p.y, 60, innerHeight - 20); el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }; for (const b of $('#bulles').children) pl(b, +b.dataset.i, 1.75); [...$('#noms').children].forEach((d, i) => pl(d, i, 1.42)); }

/* ---------- évènements du jeu -> sons, bulles, vibrations ---------- */
const parler = {}; function dit(i, ts, p = 1, d = 900) { const n = performance.now(); if (Math.random() > p || (parler[i] || 0) > n) return; parler[i] = n + 1500; bulle(i, ts[Math.floor(Math.random() * ts.length)], d); }
function reagir(e) {
  vue.effet(e); if (reseau && mode === 'ligne') reseau.noter(e); const a = partie.g[e.i], P = a && PERSOS[vue.cles[e.i]], h = P?.voix || 1, pan = a ? borne((a.x - vue.cx) / 7, -1, 1) : 0, loc = a?.local, k = mode === 'demo' ? .0 : 1; if (mode === 'demo') return; const J = (n, o = {}) => son.jouer(n, { pan, ...o });
  switch (e.k) {
    case 'prise': J('pioche' + (1 + Math.floor(Math.random() * 3)), { v: 1.15 }); if (e.glisse) J('glisse', { v: .8 }); if (e.sauve) { bandeau('Sauvé !', noms[e.i] || '', 1100); J('corde', { v: .7 }); } if (loc) vibrer(12); if (e.friable) dit(e.i, ['Ça craque !', 'C\'est mou !'], .9); if (e.glisse) dit(e.i, ['Ça glisse !', 'Du verglas !'], .9); break;
    case 'lance': J('lance', { v: .6, h: mel(.85, 1.2, borne(e.vy / 18, 0, 1)) }); J('hop' + (1 + Math.floor(Math.random() * 3)), { v: .26, h }); dit(e.i, ['Hop !', 'Je monte !', 'Tiens bon !', 'Allez !'], .16, 700); if (loc) vibrer(8); break;
    case 'lache': dit(e.i, ['Oups.', 'Ah.'], .8); break;
    case 'vide': J('vide', { v: .5 }); dit(e.i, ['Y a rien !', 'Du vide !'], .6, 700); break;
    case 'fatigue': J('cri3', { v: .38, h }); dit(e.i, ['J\'en peux plus !'], 1); if (loc) vibrer([40, 40, 40]); break;
    case 'friable': J('casse', { v: .8 }); J('ouf', { h, v: .6 }); break;
    case 'pose': J('pose', { v: borne(.25 + e.dur / 18, .2, .9) }); if (e.dur > 11) J('ouf', { h, v: .7 }); break;
    case 'craque': son.jouer('craque', { v: .7, pan: borne((e.x - vue.cx) / 7, -1, 1) }); break;
    case 'brise': J('brise', { v: .8 }); J('ouf', { h }); vibrer(60); break;
    case 'charge': J('bouc', { v: .9 }); J('cri2', { v: .4, h }); dit(e.i, ['LE BOUC !'], 1, 1100); vibrer(60); break;
    case 'objet': if (e.type === 'edelweiss') { J('fleur', { v: .55 }); } else { J('thermos', { v: .8 }); bandeau('Soupe chaude', 'Prises infinies', 1500); } break;
    case 'fige': J('gel', { v: .9 }); J('brr', { v: .4, h }); vibrer([80, 30, 120]); if (partie.g.some(b => !b.fige)) bandeau((noms[e.i] || P.nom) + ' est gelé', 'Remorquez-le hors de la Brume'); break;
    case 'degele': J('degel', { v: .9 }); bandeau('Dégelé !', noms[e.i] || P.nom, 1300); break;
    case 'tendue': if (e.v > 11) son.jouer('corde', { v: borne(e.v / 28, .15, .6) }); break;
    case 'refuge': if (e.r < 5) { son.jouer('refuge', { v: .8, alea: 0 }); bandeau(nomRefuge(e.r), `${e.r * ETAGE} m · ${BIOMES[e.r].nom}`, 3000); if (mode !== 'demo') { const r = lire('refuge', {}); if (r.jour !== jour || r.r < e.r) garder('refuge', { jour, r: e.r }); } } else if (e.r > 5) { son.jouer('refuge', { v: .8, alea: 0 }); bandeau(nomRefuge(e.r), e.r * ETAGE + ' m. Vous êtes fous.', 3000); } break;
    case 'sommet': son.jouer('sommet', { v: .95, alea: 0 }); bandeau('Le Sommet !', '500 m. Vous l\'avez fait.', 5200); finSommet(); break;
  }
}
function finSommet() { garder('sommets', lire('sommets', 0) + 1); noterRecord(); }
function noterRecord() { if (mode === 'demo' || depart) return false; const a = partie.altitude; let neuf = false; if (a > record()) { garder('record', a); neuf = true; } const j = lire('jour', {}); if (j.jour !== jour || j.a < a) garder('jour', { jour, a }); return neuf; }

/* ---------- leçon de départ ---------- */
function lecon(dt) {
  if (!tuto) return; tuto.t += dt; const p = partie, z = $('#lecon'), L = p.g.filter(a => a.local); if (!L.length) return; const fait = L.reduce((s, a) => s + a.stats.lances, 0), prises = p.journal.filter(e => e.k === 'prise' && p.g[e.i].local).length; let t = '', s = '', doigt = ''; ralenti = 1;
  const vol = L.find(a => a.etat === 'libre' && a.vy < 6 && a.y > 2.2), tenu = L.some(a => a.bas && a.etat !== 'libre'), tire = L.some(a => a.bas && Math.hypot(a.dx, a.dy) > .5);
  if (vol && prises < 3) { t = 'POSE LE POUCE !'; s = 'Vite, avant de tomber'; doigt = 'tape'; ralenti = vol.vy < 3 && vol.vy > -7 ? .22 : .8; }
  else if (fait === 0 || (prises === 0)) { if (!tenu) { t = 'Pose ton pouce'; s = mode === 'pouces' ? 'Un pouce par grimpeur, à gauche et à droite' : mode === 'meme' ? 'Chacun de son côté de l\'écran' : 'N\'importe où sur l\'écran'; doigt = 'tape'; } else if (!tire) { t = 'Tire vers le bas'; s = 'Comme un lance-pierre'; doigt = 'tire'; } else { t = 'Lâche !'; s = 'Vise la paroi, pas le ciel'; doigt = 'lache'; } }
  else if (prises < 3) { t = 'Garde le pouce posé'; s = 'Si tu le lèves, tu tombes'; const autre = p.g.find(a => a.etat === 'pose' || (a.etat === 'prise' && a.y < Math.max(...p.g.map(b => b.y)) - 1.5)); if (autre && p.g.length > 1) s = 'Tu tiens. À ' + (mode === 'pouces' ? 'l\'autre pouce' : (noms[autre.i] || PERSOS[persos[autre.i]].nom)) + ' de sauter'; doigt = 'garde'; }
  else if (p.maxY < 13) { t = 'Un tient, l\'autre saute'; s = 'La corde fait 7 mètres. Montez à tour de rôle.'; }
  else { tuto = null; ralenti = 1; garder('tuto', true); p.brume = Math.min(p.brume, p.haut - 19); p.pauseBrume = 3; bandeau('La Brume monte', 'Elle gèle tout. Ne la laissez pas vous toucher.', 3600); son.jouer('vent', { v: .9 }); }
  z.classList.toggle('vu', !!t); if (z.dataset.t !== t) { z.dataset.t = t; z.querySelector('b').textContent = t; } z.querySelector('span').textContent = s; z.dataset.d = doigt;
}

/* ---------- l'enquête ---------- */
const RAISONS = {
  lance: (f, n) => f.pend.length ? ['A sauté pendant que ' + n(f.pend[0]) + ' pendait au bout de sa corde.', 'A lâché ' + n(f.pend[0]) + ' pour faire un beau saut.'] : ['A sauté alors que plus personne ne tenait.', 'A voulu briller. Personne ne tenait la corde.', 'S\'est élancé sans regarder qui s\'accrochait. Personne.'],
  lache: (f, n) => f.pend.length ? ['A levé le pouce. ' + n(f.pend[0]) + ' comptait dessus.'] : ['A levé le pouce. Juste comme ça.', 'Avait une seule chose à faire : garder le pouce posé.'],
  fatigue: () => ['Plus de force dans les bras.', 'A tenu trop longtemps. C\'est beau, mais c\'est raté.'], glisse: () => ['S\'est accroché à du verglas. C\'était bleu et ça brillait.', 'A confondu la glace vive avec une prise.'],
  friable: () => ['A misé la vie de tous sur de la neige pourrie.', 'La prise a cassé. Elle était marron, c\'était un indice.'], glacon: () => ['Un glaçon sur la tête. Circonstance atténuante.', 'N\'a pas regardé en l\'air.'],
  bouc: () => ['Coup de boule de bouc.', 'A dérangé un bouc. Le bouc a gagné.'], lent: () => ['A traîné derrière. La Brume l\'a rattrapé.', 'Prenait des photos. La Brume, non.'], arrache: () => ['Arraché de la paroi par ses propres amis.'],
};
const CPLT = { lance: 'venait de sauter', lache: 'venait de lâcher', fatigue: 'n\'avait plus de bras', glisse: 'glissait sur le verglas', friable: 'a vu sa prise casser', glacon: 'dormait sous un glaçon', bouc: 'discutait avec un bouc', gele: 'était déjà un glaçon', arrache: 's\'est fait arracher' };
function ouvrirEnquete() {
  const f = partie.fini, neuf = noterRecord(); enquete = { t: 0, f, neuf, i0: 0, tr: 0, phase: 'chute' }; doigts.clear(); $('#lecon').classList.remove('vu'); tuto = null; son.ambiance({ nappe: 0, arpege: 0, basse: 0, batterie: 0, tension: 0 }); son.jouer('cri1', { v: .5, h: PERSOS[vue.cles[f.i]].voix });
}
function rejouerFilm(dt) {
  const E = enquete, f = E.f; E.t += dt;
  if (E.phase === 'chute') { if (E.t > .75) { E.phase = 'film'; E.t = 0; let k = histo.findIndex(h => h.t >= f.quand - 2.3); E.tp = histo[Math.max(0, k)]?.t ?? 0; document.body.classList.add('film'); son.jouer('rembobine', { v: .6, alea: 0 }); $('#film b').textContent = Math.max(0, Math.floor(f.altitude)) + ' m'; } return histo[histo.length - 1]; }
  const d = E.tp - f.quand; if (E.phase === 'film') { const v = d < -.55 ? .85 : d < .10 ? .16 : .42; E.tp += dt * v; son.ralenti(true); if (d > .62) { E.phase = 'tampon'; E.t = 0; son.jouer('tampon', { v: 1, alea: 0 }); vibrer(120); $('#tampon b').textContent = noms[f.i] || PERSOS[vue.cles[f.i]].nom; $('#tampon').style.setProperty('--c', PERSOS[vue.cles[f.i]].c); document.body.classList.add('tampon'); } }
  else if (E.phase === 'tampon' && E.t > 1.55) { E.phase = 'fini'; son.ralenti(false); document.body.classList.remove('film', 'tampon'); afficherVerdict(); }
  let k = histo.findIndex(h => h.t >= E.tp); if (k < 0) k = histo.length - 1; const A = histo[Math.max(0, k - 1)], B = histo[k]; if (!A || !B) return histo[histo.length - 1]; const u = B.t > A.t ? borne((E.tp - A.t) / (B.t - A.t), 0, 1) : 1; return { t: E.tp, brume: mel(A.brume, B.brume, u), g: B.g.map((b, i) => ({ ...b, x: mel(A.g[i].x, b.x, u), y: mel(A.g[i].y, b.y, u) })) };
}
function titres(f) {
  const out = f.stats.map(() => null), S = f.stats, n = S.length, meilleur = (k, min) => { let b = -1, v = min; S.forEach((s, i) => { if (s[k] > v && !out[i]) { v = s[k]; b = i; } }); return b; };
  const L = [['sauve', 0, 'Le Sauveur', s => s.sauve + (s.sauve > 1 ? ' sauvetages' : ' sauvetage')], ['boucs', 0, 'Tête de bouc', s => s.boucs + (s.boucs > 1 ? ' coups de boule reçus' : ' coup de boule reçu')], ['gels', 0, 'Le Glaçon', s => 'gelé ' + (s.gels > 1 ? s.gels : 'une') + ' fois'], ['tenu', 6, 'Le Rocher', s => 'a tenu les autres ' + Math.round(s.tenu) + ' s'], ['fleurs', 1, 'Fleuriste', s => s.fleurs + ' edelweiss'], ['traine', f.t * .55, 'Le Boulet', s => 'dernier ' + Math.round(s.traine / f.t * 100) + ' % du temps'], ['rate', 3, 'Attrape-nuage', s => s.rate + ' prises dans le vide'], ['lances', 3, 'Kangourou', s => s.lances + ' sauts']];
  for (const [k, m, t, d] of L) { const i = meilleur(k, m); if (i >= 0) out[i] = [t, d(S[i])]; } return out.map((o, i) => o || ['Touriste', S[i].lances + ' sauts']);
}
function afficherVerdict() {
  const f = enquete.f, n = i => noms[i] || PERSOS[vue.cles[i]].nom, choix = (RAISONS[f.raison] || RAISONS.lache)(f, n), txt = choix[Math.floor((f.t * 7) % choix.length)]; derniere = { f, txt, coupable: n(f.i) };
  $('#v-alt').textContent = f.altitude + ' m'; $('#v-rec').textContent = partie.gagne ? 'Sommet atteint' : enquete.neuf ? 'Nouveau record' : depart ? 'parti de ' + depart * ETAGE + ' m' : 'Record : ' + record() + ' m'; $('#v-nom').textContent = n(f.i); $('#v-img').src = `assets/tete_${vue.cles[f.i]}.webp`; $('#v-coupable').style.setProperty('--c', PERSOS[vue.cles[f.i]].c); $('#v-txt').textContent = txt; $('#v-cplt').textContent = f.complice ? 'Complice : ' + n(f.complice.i) + ', qui ' + (CPLT[f.complice.k] || 'regardait ailleurs') + '.' : '';
  const T = titres(f), z = $('#v-liste'); z.replaceChildren(); T.forEach((t, i) => { const li = document.createElement('li'); li.style.setProperty('--c', PERSOS[vue.cles[i]].c); const im = new Image(); im.src = `assets/tete_${vue.cles[i]}.webp`; im.alt = ''; const b = document.createElement('b'); b.textContent = t[0]; const s = document.createElement('span'); s.textContent = n(i) + ', ' + t[1]; const d = document.createElement('div'); d.append(b, s); li.append(im, d); z.append(li); });
  const r = Math.min(4, partie.refuge); $('#v-refuge').hidden = r < 1; $('#v-refuge b').textContent = 'Repartir de ' + r * ETAGE + ' m'; $('#v-refuge').dataset.r = r; const h = mode !== 'ligne' || reseau?.hote(); $('#v-bas b').textContent = h ? (r ? 'Depuis le bas' : 'On remonte !') : 'On attend ' + reseau.nomHote(); $('#v-bas').disabled = !h; if (!h) $('#v-refuge').hidden = true;
  const deb = lire('yeti', false); if (!deb && record() >= PERSOS.yeti.debloque) { garder('yeti', true); setTimeout(() => toast('Nouveau grimpeur débloqué : Yéti', 4200), 700); } montrer('verdict');
}
async function partager() {
  const d = derniere, n = noms.filter(Boolean).filter(x => !NOMS_POUCES.includes(x)), moi = (lire('nom', '') || 'un ami').normalize('NFD').replace(/[^\w]/g, '').slice(0, 12) || 'ami'; const url = ADRESSE + `#defi-${jour}-${d.f.altitude}-${moi}`; const t = `LÂCHE PAS ! ${d.f.altitude} m sur la montagne du ${dateDe(jour)}${n.length > 1 ? ' avec ' + n.join(', ') : ''}.\nCoupable : ${d.coupable}. ${d.txt}\nFais mieux :`; await envoyer(t, url);
}
async function envoyer(t, url) { try { if (!estClaude() && navigator.share) { await navigator.share({ text: t, url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(t + ' ' + url); toast('Copié. Colle-le dans ta conversation.'); } catch { const z = $('#copie'); z.querySelector('textarea').value = t + ' ' + url; z.classList.add('vu'); z.querySelector('textarea').select(); } }

/* ---------- boucle ---------- */
function mettrePause(v) { if (ecran !== 'jeu' || enquete) return; pause = v && mode !== 'ligne'; $('#e-pause').classList.toggle('vu', v); }
const PLANCHER = devicePixelRatio >= 2 && innerWidth < 700 ? 1.3 : 1; let avant = performance.now(), lentMs = 16, alerteLent = 0;
function tour(m) {
  if (window.LP_gele) return; requestAnimationFrame(tour); let dt = Math.min(.1, (m - avant) / 1000); avant = m; if (document.hidden) return; lentMs += ((dt * 1000) - lentMs) * .04; if (lentMs > 26 && vue.dpr > PLANCHER && ecran === 'jeu') { alerteLent += dt; if (alerteLent > 1.8) { vue.dpr = Math.max(PLANCHER, vue.dpr - .3); alerteLent = 0; lentMs = 17; } } else if (lentMs > 32 && ecran === 'jeu' && vue.soleil.castShadow) { alerteLent += dt; if (alerteLent > 2.5) { vue.soleil.castShadow = false; alerteLent = 0; lentMs = 17; } } else alerteLent = 0;
  avancerDe(dt);
}
function avancerDe(dt) {
  if (!partie) return; if (reseau) reseau.battre(dt); let etat = null;
  if (enquete && enquete.phase !== 'fini') etat = rejouerFilm(dt);
  else if (enquete) etat = histo[histo.length - 1];
  else if (!pause) {
    if (ecran === 'jeu') commandes(); if (tuto && mode !== 'ligne') lecon(dt); else if (tuto) { lecon(dt); ralenti = 1; }
    reste += dt * ralenti; let n = 0; while (reste >= R.pas && n < 8) {
      reste -= R.pas; n++; for (const r of robots) { if (mode === 'robot' && partie.g[0].etat === 'pose' && partie.g[0].stats.lances === 0) { partie.commande(r.i, false); continue; } r.jouer(partie); } if (partie.brumeVoulue != null && !partie.hote) partie.brume += (partie.brumeVoulue - partie.brume) * .12; partie.avancer(); for (const a of partie.g) if (a.distant) { const k = Math.exp(-14 * R.pas); a.lisX = (a.lisX || 0) * k; a.lisY = (a.lisY || 0) * k; } for (const e of partie.evts.splice(0)) reagir(e);
      histo.push({ t: partie.t, brume: partie.brume, g: partie.g.map(a => ({ i: a.i, x: a.x + (a.lisX || 0), y: a.y + (a.lisY || 0), vx: a.vx, vy: a.vy, etat: a.etat, dx: a.dx, dy: a.dy, force: a.force, gel: a.gel, fige: a.fige, sonne: a.sonne, chaud: a.chaud, glisse: a.glisse, local: a.local })) }); if (histo.length > 900) histo.shift(); if (partie.fini) break;
    } if (n >= 8) reste = 0; etat = histo[histo.length - 1];
    if (partie.fini) { if (mode === 'demo') return demo(); if (!enquete) ouvrirEnquete(); }
    if (mode === 'demo' && partie.t > 75) return demo();
  } else etat = histo[histo.length - 1];
  if (!etat) return; const film = enquete && (enquete.phase === 'film' || enquete.phase === 'tampon'), f = enquete?.f; let o = { brume: etat.brume, dt: pause ? 0 : film ? dt * (enquete.phase === 'tampon' ? .12 : .5) : dt * ralenti, decal: ecran === 'titre' || ecran === 'perso' || ecran === 'salon' || ecran === 'ligne' ? .20 : ecran === 'verdict' ? .1 : mode === 'pouces' || mode === 'meme' ? .07 : .04 };
  if (film) { const c = etat.g[f.i]; o.brume = Math.min(etat.brume, c.y - 3.4); const pr = doux(-1.2, 0, enquete.tp - f.quand); o.cible = { x: c.x, y: c.y + .3 }; o.zoom = mel(15, 7.4, pr); o.visees = true; } vue.rendre(etat.g, o); placerBulles(); if (ecran === 'jeu') tableau(etat);
}
let tMus = 0, vAlt = -1; function tableau(e) {
  const p = partie, a = Math.max(0, Math.floor(Math.max(...e.g.filter(q => q.etat !== 'libre').map(q => q.y - .95), p.maxY))); if (a !== vAlt) { vAlt = a; $('#alt').textContent = a; const s = (p.refuge + 1) * ETAGE; $('#suite').textContent = a >= SOMMET ? 'au-dessus du sommet' : (s >= SOMMET ? 'sommet' : 'refuge') + ' dans ' + Math.max(0, s - a) + ' m'; } $('#fleurs').textContent = p.fleurs;
  const bas = Math.min(...e.g.filter(q => !q.fige).map(q => q.y), 1e9), dg = borne(1 - (bas - e.brume) / 9, 0, 1); $('#givre').style.opacity = (dg * dg * .95).toFixed(2); if (performance.now() - tMus > 250 && !enquete) { tMus = performance.now(); const h = borne(a / 60, 0, 1); son.ambiance({ nappe: .8, arpege: .35 + .5 * h, basse: a > 18 ? .8 : 0, batterie: a > 40 ? .75 * (1 - dg * .2) : 0, tension: Math.pow(dg, 1.3) * .95 }); if (dg > .75 && Math.random() < .10) dit(e.g.reduce((m, q, i) => q.y < e.g[m].y ? i : m, 0), ['Ça gèle !', 'Vite !', 'Elle arrive !'], 1); e.g.forEach((q, i) => { if (q.etat === 'prise' && q.force < .24 && !(q.chaud > 0)) dit(i, ['Je lâche !', 'Mes bras !', 'Dépêche !'], .5); }); }
}

/* ---------- menus ---------- */
let choix = { n: 2, ks: lire('groupe', ['momo', 'zaza', 'rene', 'gigi']), pour: 'meme' };
const dispo = () => Object.keys(PERSOS).filter(k => !PERSOS[k].debloque || lire('yeti', false) || record() >= PERSOS[k].debloque);
function dessinerPersos() {
  const z = $('#places'); z.replaceChildren(); z.dataset.n = choix.n; $$('#combien button').forEach(b => b.classList.toggle('oui', +b.dataset.n === choix.n)); $('#combien').hidden = choix.pour !== 'meme'; $('#perso-titre').textContent = choix.pour === 'meme' ? 'Qui grimpe ?' : choix.pour === 'pouces' ? 'Un pouce, un grimpeur' : 'Ton grimpeur';
  const n = choix.pour === 'meme' ? choix.n : choix.pour === 'robot' ? 1 : 2; for (let i = 0; i < n; i++) { const k = choix.ks[i], b = document.createElement('button'); b.className = 'place'; b.style.setProperty('--c', PERSOS[k].c); const im = new Image(); im.src = `assets/tete_${k}.webp`; im.alt = ''; const t = document.createElement('b'); t.textContent = PERSOS[k].nom; const s = document.createElement('span'); s.textContent = choix.pour === 'pouces' ? NOMS_POUCES[i].toLowerCase() : choix.pour === 'robot' ? 'touche pour changer' : n > 2 ? ['en bas à gauche', 'en bas à droite', n === 3 ? 'en haut' : 'en haut à gauche', 'en haut à droite'][i] : ['à gauche', 'à droite'][i]; b.append(im, t, s); b.onclick = () => { son.jouer('clic'); const l = dispo(), pris = choix.ks.slice(0, n).filter((_, j) => j !== i); let q = l.indexOf(k); do q = (q + 1) % l.length; while (pris.includes(l[q]) && l.length > n); choix.ks[i] = l[q]; garder('groupe', choix.ks); if (i === 0) garder('perso', l[q]); dessinerPersos(); }; z.append(b); }
  const r = lire('refuge', {}); $('#p-refuge').hidden = !(r.jour === jour && r.r > 0); $('#p-refuge b').textContent = 'Partir de ' + Math.min(4, r.r || 0) * ETAGE + ' m';
}
function partir(dep = 0) {
  son.reveiller(); const k = choix.ks, uniq = a => { const v = []; for (let c of a) { if (v.includes(c)) c = Object.keys(PERSOS).find(q => !v.includes(q)); v.push(c); } return v; };
  if (choix.pour === 'pouces') commencer({ m: 'pouces', ks: uniq(k.slice(0, 2)), ns: NOMS_POUCES, loc: [0, 1], dep }); else if (choix.pour === 'robot') { const ks = uniq([k[0], k[0] === 'rene' ? 'zaza' : 'rene']); commencer({ m: 'robot', ks, ns: ['Toi', PERSOS[ks[1]].nom], loc: [0], bots: [1], dep }); } else { const ks = uniq(k.slice(0, choix.n)); commencer({ m: 'meme', ks, ns: ks.map(q => PERSOS[q].nom), loc: ks.map((_, i) => i), dep }); }
}
function accueil() { document.body.classList.remove('film', 'tampon'); son.ralenti(false); $('#e-pause').classList.remove('vu'); pause = false; quitterSalon(); demo(); montrer('titre'); const j = lire('jour', {}); $('#t-jour').textContent = defi ? `${defi.nom} a fait ${defi.a} m. Fais mieux.` : 'Montagne du ' + dateDe(jour) + (j.jour === jour && j.a ? ' · ' + j.a + ' m aujourd\'hui' : ''); son.ambiance({ nappe: .75, arpege: .45, basse: 0, batterie: 0, tension: 0 }); }
const clics = {
  meme: () => { choix.pour = 'meme'; dessinerPersos(); montrer('perso'); }, solo: () => montrer('solo'), pouces: () => { choix.pour = 'pouces'; dessinerPersos(); montrer('perso'); }, robot: () => { choix.pour = 'robot'; dessinerPersos(); montrer('perso'); },
  ligne: () => { $('#ailleurs').hidden = !estClaude(); $('#ici').hidden = estClaude(); $('#ligne-info').textContent = ''; $('#nom').value = lire('nom', ''); dessinerMoi(); montrer('ligne'); }, retour: () => ecran === 'salon' ? (quitterSalon(), montrer('ligne')) : montrer('titre'), accueil, partir: () => partir(0), 'partir-refuge': () => partir(Math.min(4, lire('refuge', {}).r || 0)),
  creer: () => { sauverNom(); entrerSalon(nouveauCode(), true); }, rejoindre: () => { sauverNom(); const c = codePropre($('#saisie').value); if (c.length < 4) { $('#ligne-info').textContent = 'Le code fait 4 lettres.'; return; } entrerSalon(c, false); },
  inviter: () => envoyer('Encorde-toi avec moi dans LÂCHE PAS ! Code ' + salon.code + ' :', ADRESSE + '#salon-' + salon.code), go: () => reseau?.lancer(0), pause: () => mettrePause(true), reprendre: () => mettrePause(false), 'v-bas': () => rejouer(0), 'v-refuge': () => rejouer(+$('#v-refuge').dataset.r), partager, son: () => { son.reveiller(); const m = son.basculer(); $$('[data-a=son]').forEach(b => b.dataset.muet = m ? 1 : 0); }, fermer: () => $('#copie').classList.remove('vu'), aide: () => { garder('tuto', false); toast('La leçon revient à ton prochain départ du bas.'); },
};
const sauverNom = () => garder('nom', ($('#nom').value.trim() || 'Grimpeur').slice(0, 12));
function dessinerMoi() { const k = PERSOS[lire('perso', 'momo')] ? lire('perso', 'momo') : 'momo'; $('#moi img').src = `assets/tete_${k}.webp`; $('#moi').style.setProperty('--c', PERSOS[k].c); $('#moi span').textContent = PERSOS[k].nom; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; son.reveiller(); son.jouer('clic', { v: .8 }); clics[b.dataset.a]?.(); });
$('#moi').onclick = () => { const l = dispo(), k = lire('perso', 'momo'); garder('perso', l[(l.indexOf(k) + 1) % l.length]); dessinerMoi(); };
$$('#combien button').forEach(b => b.onclick = () => { choix.n = +b.dataset.n; son.jouer('clic'); dessinerPersos(); });
$$('#phrases button').forEach(b => b.onclick = () => { if (!reseau) return; reseau.s.publier({ ph: [Date.now() % 1e7, b.textContent] }); reseau.s.pousser(); bulle(reseau.moiI, b.textContent, 1900); });
$('#saisie').addEventListener('input', e => { e.target.value = codePropre(e.target.value); }); $('#saisie').addEventListener('keydown', e => { if (e.key === 'Enter') clics.rejoindre(); });
function lienOuvert() { const h = location.hash; let m; if (m = h.match(/^#salon-([A-Za-z]{4})$/)) { $('#nom').value = lire('nom', ''); $('#saisie').value = codePropre(m[1]); dessinerMoi(); if (lire('nom', '')) entrerSalon(codePropre(m[1]), false); else { montrer('ligne'); $('#ligne-info').textContent = 'Mets ton prénom, puis « Rejoindre ».'; } return true; } if (m = h.match(/^#defi-(\d{1,5})-(\d{1,5})-(\w{1,12})$/)) { jour = +m[1]; defi = { a: +m[2], nom: m[3] }; $('#t-jour').textContent = `${defi.nom} a fait ${defi.a} m. Fais mieux.`; } return false; }
addEventListener('hashchange', () => { if (ecran === 'titre' || ecran === 'ligne') lienOuvert(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { doigts.clear(); if (ecran === 'jeu') mettrePause(true); son.ctx?.suspend?.(); } else { son.ctx?.resume?.(); avant = performance.now(); } });

(async () => {
  await Promise.all([vue.init(v => $('#charge i').style.width = Math.round(v * 100) + '%'), document.fonts.load('800 20px "Barlow Semi Condensed"').catch(() => { }), document.fonts.load('40px "Climate Crisis"').catch(() => { })]);
  vue.chauffer(new Partie({ graine: graineDuJour(JOUR), n: 2, depart: 1 })); $$('[data-a=son]').forEach(b => b.dataset.muet = son.muet ? 1 : 0); accueil(); lienOuvert(); requestAnimationFrame(t => { avant = t; tour(t); }); document.body.classList.add('pret'); window.pret = 1;
})().catch(e => { console.error(e); $('#charge span').textContent = 'Le jeu n\'a pas pu se charger. Recharge la page.'; });
window.LP = { get partie() { return partie; }, get ecran() { return ecran; }, get enquete() { return enquete; }, get reseau() { return reseau; }, get robots() { return robots; }, set robots(v) { robots = v; }, vue, son, avancerDe, Robot, commencer, doigts, clics, tour, garder, lire, montrer };
