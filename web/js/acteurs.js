// Personnages, corde, accessoires et particules.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { avecBord, horloge, lum } from './decor.js';
import { borne, mel, doux, hacher } from './hasard.js';
import { R } from './partie.js';

export const PERSOS = {
  momo: { nom: 'Momo', c: '#ff4a3a', c2: '#ffe7c2', voix: 1, oeil: [.150, .075, .330], sourcil: '#5b3420', paupiere: '#ffcaa0', debloque: 0 },
  zaza: { nom: 'Zaza', c: '#ffc021', c2: '#a9743c', voix: 1.38, oeil: [.146, .060, .335], sourcil: '#6b3a1c', paupiere: '#f0b184', debloque: 0 },
  rene: { nom: 'René', c: '#1fb8ac', c2: '#f4ead2', voix: .74, oeil: [.150, .070, .330], sourcil: '#ffffff', paupiere: '#ffbf98', debloque: 0 },
  gigi: { nom: 'Gigi', c: '#ff4d97', c2: '#38e1d0', voix: 1.2, oeil: [.146, .055, .335], sourcil: '#2a1410', paupiere: '#c98458', debloque: 0 },
  yeti: { nom: 'Yéti', c: '#7fb4ff', c2: '#ffffff', voix: .58, oeil: [.135, .085, .372], sourcil: '#dfeeff', paupiere: '#5a86c9', debloque: 200 },
};
const MATS = {
  mat: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), brillant: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }), metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }),
  neige: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), glace: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .1, emissive: '#1a6fb0', emissiveIntensity: .35, transparent: true, opacity: .92 }),
  cristal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, emissive: '#7a4bff', emissiveIntensity: .8, flatShading: true }), lumiere: () => new THREE.MeshBasicMaterial({ color: '#ffd98a' }),
};
const cacheMat = {}; const mat = n => cacheMat[n] ??= (n === 'lumiere' ? MATS[n]() : avecBord(MATS[n] ? MATS[n]() : MATS.mat()));
export const modeles = {};
export async function charger(suivi = () => {}) {
  const L = new GLTFLoader(), noms = [...Object.keys(PERSOS).map(p => 'perso_' + p), 'decors']; let fait = 0;
  await Promise.all(noms.map(async f => {
    const g = await L.loadAsync(new URL('../assets/' + f + '.glb', import.meta.url).href); const lot = modeles[f] = {};
    for (const o of [...g.scene.children]) { const n = o.name.replace(/^.*?_/, ''); o.position.set(0, 0, 0); o.traverse(q => { if (q.isMesh) { q.material = mat(q.material.name); q.castShadow = q.receiveShadow = true; } }); lot[f === 'decors' ? o.name : o.name.split('_').pop()] = o; }
    suivi(++fait / noms.length);
  })); return modeles;
}
// objets montrés une fois pendant le chargement : leurs programmes graphiques sont prêts avant de jouer
export function echauffement() {
  const g = new THREE.Group(); let i = 0; for (const n in modeles.decors) { const o = piece('decors', n); o.position.set((i % 5) * 2 - 4, Math.floor(i++ / 5) * 3 - 3, 0); g.add(o); }
  const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mGlace); g.add(b, panneau(0), panneau(5)); const m = piece('decors', 'mammouth'); m.traverse(q => { if (q.isMesh) q.material = mMammouth; }); g.add(m); return g;
}
export const piece = (lot, n) => { const o = modeles[lot][n].clone(); return o; };

const gOeil = new THREE.SphereGeometry(1, 20, 14), gPup = new THREE.SphereGeometry(1, 14, 10), gSour = new THREE.CapsuleGeometry(.026, .13, 4, 10).rotateZ(Math.PI / 2), gBouche = new THREE.SphereGeometry(1, 20, 14);
const gSourire = new THREE.TorusGeometry(.10, .017, 6, 16, Math.PI * .8).rotateZ(Math.PI * 1.1);
const mOeil = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .25 }), mPup = new THREE.MeshStandardMaterial({ color: '#17121c', roughness: .15 }), mBouche = new THREE.MeshStandardMaterial({ color: '#4a1420', roughness: .6 }), mLangue = new THREE.MeshStandardMaterial({ color: '#ff6b7a', roughness: .5 }), mEclat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const mGlace = avecBord(new THREE.MeshStandardMaterial({ color: '#8fdcff', roughness: .08, transparent: true, opacity: .46, emissive: '#2a8fe0', emissiveIntensity: .25, depthWrite: false }), { k: 2.4, exp: 1.8 });
const mMammouth = avecBord(new THREE.MeshStandardMaterial({ vertexColors: true, color: '#6fc4ff', roughness: .3, emissive: '#0b3f7a', emissiveIntensity: .5 }));
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), q0 = new THREE.Quaternion(), BAS = new THREE.Vector3(0, -1, 0);
const amort = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// Un personnage = une seule maille. Chaque pièce suit son os : un seul appel graphique au lieu de trente.
const corpsPrets = {}, BLANC = new THREE.Color('#fff'), RIEN = new THREE.Matrix4().makeScale(0, 0, 0);
function preparer(cle) {
  if (corpsPrets[cle]) return corpsPrets[cle]; const P = PERSOS[cle], lot = [];
  const ajoute = (geo, os, rug, { m, c, miroir } = {}) => {
    const g = geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); if (m) g.applyMatrix4(m); const n = g.attributes.position.count;
    if (!g.index) g.setIndex([...Array(n).keys()]); if (miroir) { const p = g.attributes.position, q = g.attributes.normal, d = g.index; for (let i = 0; i < n; i++) { p.setX(i, -p.getX(i)); q.setX(i, -q.getX(i)); } for (let i = 0; i < d.count; i += 3) { const t = d.getX(i); d.setX(i, d.getX(i + 2)); d.setX(i + 2, t); } }
    const col = new Float32Array(n * 3), src = g.attributes.color, k = new THREE.Color(c || '#fff'); for (let i = 0; i < n; i++) { col[i * 3] = c ? k.r : src.getX(i); col[i * 3 + 1] = c ? k.g : src.getY(i); col[i * 3 + 2] = c ? k.b : src.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => g.attributes.normal.getComponent(Math.floor(i / 3), i % 3)), 3));
    const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = g.attributes.position.getX(i); pos[i * 3 + 1] = g.attributes.position.getY(i); pos[i * 3 + 2] = g.attributes.position.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const ix = new Uint8Array(n * 4), w = new Float32Array(n * 4), r = new Float32Array(n); for (let i = 0; i < n; i++) { ix[i * 4] = os; w[i * 4] = 1; r[i] = rug; } g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setAttribute('aRug', new THREE.BufferAttribute(r, 1)); g.setIndex([...g.index.array]); lot.push(g);
  };
  const G = n => { let g; modeles['perso_' + cle][n].traverse(q => { if (q.isMesh) g ??= q.geometry; }); return g; }, S = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);
  ajoute(G('corps'), 0, .78); ajoute(G('tete'), 1, .72);
  [-1, 1].forEach((s, i) => { ajoute(G('manche'), 2 + i, .8); ajoute(G('moufle'), 4 + i, .8, { miroir: s > 0 }); ajoute(G('piolet'), 6 + i, .3); ajoute(G('jambe'), 8 + i, .8); ajoute(G('botte'), 10 + i, .7);
    ajoute(gOeil, 12 + i, .22, { m: S(.128, .143, .080), c: '#ffffff' }); ajoute(gPup, 14 + i, .15, { m: S(.058, .066, .024), c: '#17121c' }); ajoute(gPup, 16 + i, .3, { m: S(.017, .019, .008), c: '#ffffff' }); ajoute(gSour, 18 + i, .8, { c: P.sourcil }); });
  ajoute(gBouche, 20, .6, { c: '#4a1420' }); ajoute(gBouche, 21, .5, { c: '#ff6b7a' }); ajoute(gSourire, 22, .6, { c: '#4a1420' }); return corpsPrets[cle] = mergeGeometries(lot);
}
export class Grimpeur3D {
  constructor(scene, cle, i) {
    this.scene = scene; this.cle = cle; this.i = i; const P = this.P = PERSOS[cle], O = () => new THREE.Bone(), os = Array.from({ length: 23 }, O); this.g = new THREE.Group(); this.corps = new THREE.Group(); this.g.add(this.corps); scene.add(this.g); this.gel = { value: 0 }; this.eclat = { value: 0 };
    const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); mt.userData = { gel: this.gel, eclat: this.eclat }; avecBord(mt); const av = mt.onBeforeCompile; mt.onBeforeCompile = s => { av(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRug; varying float vRug;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRug=aRug;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRug;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vRug;'); }; mt.customProgramCacheKey = () => 'perso';
    this.maille = new THREE.SkinnedMesh(preparer(cle), mt); this.maille.frustumCulled = false; this.maille.castShadow = this.maille.receiveShadow = true; this.maille.bind(new THREE.Skeleton(os, os.map(() => new THREE.Matrix4())), new THREE.Matrix4()); scene.add(this.maille);
    const prop = n => os[n]; this.tronc = prop(0); this.corps.add(this.tronc);
    this.tete = new THREE.Group(); this.tete.position.set(0, .40, 0); this.corps.add(this.tete); const t = prop(1); t.position.y = .33; this.tete.add(t);
    this.bras = []; this.jambes = [];
    [-1, 1].forEach((s, k) => {
      const e = new THREE.Group(); e.position.set(s * .345, .25, .02); this.corps.add(e); e.add(prop(2 + k));
      const main = new THREE.Group(); this.corps.add(main); main.add(prop(4 + k)); const px = prop(6 + k); px.position.y = -.15; px.rotation.x = Math.PI; main.add(px);
      this.bras.push({ s, e, main, px, but: new THREE.Vector3(s * .5, -.2, .1), pos: new THREE.Vector3(s * .5, -.2, .1), v: new THREE.Vector3() });
      const h = new THREE.Group(); h.position.set(s * .165, -.37, 0); this.corps.add(h); h.add(prop(8 + k)); const b = prop(10 + k); b.position.y = -.30; h.add(b); this.jambes.push({ s, h, b, a: 0, va: 0, c: 0, vc: 0 });
    });
    const [ox, oy, oz] = P.oeil; this.yeux = []; const visage = this.visage = new THREE.Group(); visage.position.y = .33; this.tete.add(visage);
    [-1, 1].forEach((s, k) => {
      const y = new THREE.Group(); y.position.set(s * ox, oy, oz); y.rotation.y = s * .25; visage.add(y); y.add(prop(12 + k)); const p = prop(14 + k); p.position.z = .072; y.add(p); const ec = prop(16 + k); ec.position.set(.020, .026, .096); y.add(ec);
      const so = prop(18 + k); so.position.set(s * ox * 1.04, oy + .185, oz + .085); so.rotation.y = s * .3; visage.add(so); this.yeux.push({ s, y, p, ec, so, px: 0, py: 0 });
    });
    const by = cle === 'rene' ? -.275 : cle === 'yeti' ? -.17 : -.225; this.bouche = new THREE.Group(); this.bouche.position.set(0, by, cle === 'yeti' ? .40 : .325); this.bouche.rotation.x = .38; visage.add(this.bouche);
    this.trou = prop(20); this.bouche.add(this.trou); this.langue = prop(21); this.bouche.add(this.langue); this.sourire = prop(22); this.sourire.position.set(0, .06, .035); this.bouche.add(this.sourire);
    this.bloc = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1.35, 5, 7, 5), mGlace); { const p = this.bloc.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const h = hacher(Math.round(p.getX(k) * 9), Math.round(p.getY(k) * 9), Math.round(p.getZ(k) * 9)); const l = Math.max(Math.abs(p.getX(k)) / .75, Math.abs(p.getZ(k)) / .675); p.setXYZ(k, p.getX(k) * (.90 + h * .16), p.getY(k) * (.94 + h * .1) + .12, p.getZ(k) * (.9 + h * .16)); } this.bloc.geometry.computeVertexNormals(); } this.bloc.visible = false; this.bloc.renderOrder = 3; this.corps.add(this.bloc);
    this.pos = new THREE.Vector3(); this.rz = 0; this.vrz = 0; this.ry = 0; this.sx = 0; this.sy = 0; this.vsx = 0; this.vsy = 0; this.ouv = 0; this.cligne = 2; this.temps = i * 3.7; this.etire = 1; this.vet = 0; this.cote = i % 2 ? 1 : -1;
    // jauge de force
    this.jauge = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { v: { value: 1 }, o: { value: 0 }, c: { value: new THREE.Color(P.c) }, t: horloge }, vertexShader: 'varying vec2 u; void main(){u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float v,o,t; uniform vec3 c; void main(){ float r=length(u); float a=fract(atan(u.x,u.y)/6.2832+1.); float an=smoothstep(.60,.64,r)*smoothstep(.86,.82,r); float bo=smoothstep(.54,.58,r)*smoothstep(.92,.88,r); float p=step(a,v); vec3 k=mix(vec3(1.,.16,.12),c,smoothstep(.18,.42,v)); float bat=v<.3?.72+.28*sin(t*18.):1.; vec3 col=mix(vec3(.06,.09,.2),mix(k,vec3(1.),.12),an*p); gl_FragColor=vec4(col,bo*o*bat*mix(.55,1.,an*p)); }' })); this.jauge.renderOrder = 20; scene.add(this.jauge);
  }
  retirer() { this.scene.remove(this.g, this.jauge, this.maille); this.maille.skeleton.dispose(); this.maille.material.dispose(); this.jauge.material.dispose(); }
  // e : état affiché {x,y,vx,vy,etat,dx,dy,force,fige,gel,sonne,gx,gy,chaud}
  maj(e, dt, ctx = {}) {
    this.temps += dt; const T = this.temps, prise = e.etat === 'prise', pose = e.etat === 'pose', m = Math.min(1, Math.hypot(e.dx || 0, e.dy || 0)), tire = (prise || pose) && m > .05;
    // étirement élastique quand on tire
    const bx = prise ? (e.dx || 0) * .75 : pose ? (e.dx || 0) * .22 : 0, by = prise ? (e.dy || 0) * .85 : pose ? -m * .28 : 0;
    this.vsx += ((bx - this.sx) * 420 - this.vsx * 26) * dt; this.vsy += ((by - this.sy) * 420 - this.vsy * 26) * dt; this.sx += this.vsx * dt; this.sy += this.vsy * dt;
    const respire = Math.sin(T * 2.4) * .018, faible = prise && e.force < .3 && !(e.chaud > 0) ? (1 - e.force / .3) : 0, trem = faible * Math.sin(T * 55) * .035;
    const z = (pose ? .55 : 1.12) + this.i * .27; this.zz = amort(this.zz ?? z, z, 12, dt); this.pos.set(e.x + this.sx + trem, e.y + this.sy, this.zz); this.g.position.copy(this.pos);
    // inclinaison
    let but = 0; if (e.etat === 'libre' && !e.fige) { if (ctx.ancre && e.y < ctx.ancre.y - 1.5) but = Math.atan2(-(ctx.ancre.x - e.x), ctx.ancre.y - e.y) * .8 + Math.sin(T * 7) * .12; else but = borne(-(e.vx || 0) * .045, -.7, .7) + (e.vy < -7 ? Math.sin(T * 9) * .35 : 0); } else if (prise) but = borne(-this.sx * .55, -.6, .6) + Math.sin(T * 1.7) * .03; else if (e.fige) but = ctx.ancre ? Math.atan2(-(ctx.ancre.x - e.x), ctx.ancre.y - e.y) * .9 : 0;
    this.vrz += ((but - this.rz) * 130 - this.vrz * 13) * dt; this.rz += this.vrz * dt; this.corps.rotation.z = this.rz;
    this.ry = amort(this.ry, e.fige ? .3 : borne((e.vx || 0) * .07 - this.sx * .5 + (this.cote * .22), -.8, .8), 8, dt); this.corps.rotation.y = this.ry;
    // écrasement / allongement
    const vy = e.etat === 'libre' ? e.vy || 0 : 0; const bu = 1 + borne(vy * .012, -.10, .17) + (prise ? -this.sy * .16 : 0) - (pose ? m * .20 : 0); this.vet += ((bu - this.etire) * 260 - this.vet * 15) * dt; this.etire += this.vet * dt; const ec = borne(this.etire, .7, 1.4); this.corps.scale.set(1 / Math.sqrt(ec), ec + respire * (pose ? 1 : .4), 1 / Math.sqrt(ec));
    // tête : regarde l'action
    const rg = ctx.regard ? tmp.set(ctx.regard.x - e.x, ctx.regard.y - e.y, 5) : tmp.set(0, 1, 5); const lx = borne(rg.x / 7, -1, 1), ly = borne(rg.y / 7, -1, 1);
    this.tete.rotation.y = amort(this.tete.rotation.y, e.fige ? 0 : lx * .55 - this.ry * .6, 9, dt); this.tete.rotation.x = amort(this.tete.rotation.x, e.fige ? -.1 : -ly * .38 + (tire ? .25 * m : 0) + (vy < -8 ? -.25 : 0), 9, dt); this.tete.rotation.z = amort(this.tete.rotation.z, (e.fige ? .12 : -this.rz * .5) + Math.sin(T * 1.3) * .04 + faible * Math.sin(T * 40) * .05, 10, dt);
    this.tete.position.y = .40 + Math.sin(T * 2.4 + .6) * .01;
    // bras
    const inv = (wx, wy, wz) => { tmp2.set(wx - this.pos.x, wy - this.pos.y, wz - this.pos.z).applyAxisAngle(tmp.set(0, 0, 1), -this.rz); tmp2.applyAxisAngle(tmp.set(0, 1, 0), -this.ry); tmp2.x *= Math.sqrt(ec); tmp2.y /= ec; return tmp2; };
    this.bras.forEach((b, k) => {
      const tenant = b.s === this.cote; b.px.scale.setScalar(tenant ? 1 : 1e-4);
      if (e.fige) b.but.set(b.s * .72, .55 + b.s * .1, .25);
      else if (prise && tenant) b.but.copy(inv(e.x + this.cote * .46, e.y + R.main + .30, .62));
      else if (prise) { if (tire) b.but.set(b.s * .62, .05 - m * .2, .28); else if (ctx.poids) b.but.set(b.s * .30, -.12, .48); else b.but.set(b.s * .70, -.12 + Math.sin(T * 2 + k) * .05, .18); }
      else if (pose) { if (tire) b.but.set(b.s * .75, .15 + m * .2, -.15); else if (tenant) b.but.set(b.s * .62, -.10, .30); else b.but.set(b.s * .60, -.22 + Math.sin(T * 2.4) * .02, .12); }
      else if (vy > 3) b.but.set(b.s * .66, .98, .22); else if (vy > -6) b.but.set(b.s * .95, .55 + Math.sin(T * 13 + k * 3) * .16, .2); else b.but.set(b.s * .95 + Math.sin(T * 21 + k * 2) * .18, .70 + Math.cos(T * 21 + k * 2) * .38, .25);
      const r = prise && tenant ? 60 : 17; b.pos.x = amort(b.pos.x, b.but.x, r, dt); b.pos.y = amort(b.pos.y, b.but.y, r, dt); b.pos.z = amort(b.pos.z, b.but.z, r, dt);
      const d = tmp.copy(b.pos).sub(b.e.position), l = d.length(); d.divideScalar(l || 1); b.e.quaternion.setFromUnitVectors(BAS, d); const ll = Math.max(.34, l - .12) / .51; b.e.scale.set(1 / Math.pow(ll, .3), ll, 1 / Math.pow(ll, .3)); b.main.position.copy(b.e.position).addScaledVector(d, Math.max(.34, l - .12));
      if (tenant && (prise || (e.etat === 'libre' && vy > -6))) { q0.setFromUnitVectors(BAS, tmp2.set(this.cote * -.05, 1, -.25).normalize()); b.main.quaternion.slerp(q0, 1 - Math.exp(-20 * dt)); } else b.main.quaternion.slerp(b.e.quaternion, 1 - Math.exp(-20 * dt));
    });
    // jambes à ressort
    for (const j of this.jambes) {
      let a = pose ? 0 : -this.rz * .5 - (e.vx || 0) * .03 + j.s * (.12 + (vy < -6 ? Math.sin(T * 18 + j.s) * .5 : 0)), c = pose ? 0 : prise ? .25 + (tire ? .7 * m : 0) + Math.sin(T * 2.3 + j.s * 1.4) * .10 : vy > 2 ? .15 : -.35 + Math.sin(T * 15 + j.s * 1.6) * .55; if (pose && tire) c = .5 * m; if (e.fige) { a = j.s * .2; c = .3; }
      j.va += ((a - j.a) * 120 - j.va * 9) * dt; j.a += j.va * dt; j.vc += ((c - j.c) * 120 - j.vc * 9) * dt; j.c += j.vc * dt; j.h.rotation.set(-j.c, 0, j.a); j.b.rotation.x = j.c * .5; j.h.position.y = -.37 + (pose ? m * .10 : 0);
    }
    // visage
    this.cligne -= dt; if (this.cligne < -.12) this.cligne = 1.4 + Math.random() * 3; const peur = e.fige ? 1 : e.etat === 'libre' ? doux(-3, -11, vy) : ctx.danger || 0, effort = tire ? m : faible; let ouvre = 1 + peur * .22 - effort * .42; if (this.cligne < 0 && !peur && !e.fige) ouvre = .08; if (e.sonne > .1) ouvre = .75;
    for (const y of this.yeux) {
      y.y.scale.y = amort(y.y.scale.y, ouvre, 26, dt); let px = lx * .052 - y.s * .010, py = ly * .055; if (e.sonne > .1) { px = Math.cos(T * 16 * y.s) * .045; py = Math.sin(T * 16) * .05; } if (e.fige) { px = -y.s * .035; py = .03; } y.px = amort(y.px, px, 16, dt); y.py = amort(y.py, py, 16, dt); const kp = peur > .4 || e.fige ? .72 : 1; y.p.scale.set(kp, kp, 1); y.p.position.set(y.px, y.py, .070 - (y.px * y.px + y.py * y.py) * 4.5); y.ec.position.set(y.px + .020, y.py + .026, .094 - (y.px * y.px + y.py * y.py) * 4.5);
      y.so.position.y = amort(y.so.position.y, this.P.oeil[1] + .185 + peur * .065 - effort * .055, 18, dt); y.so.rotation.z = amort(y.so.rotation.z, y.s * (-effort * .55 + peur * .45) , 18, dt);
    }
    const cri = e.fige ? .55 : e.etat === 'libre' ? (vy < -4 ? .55 + Math.abs(Math.sin(T * 17)) * .5 : vy > 6 ? .55 : .25) : faible > .1 ? .35 + Math.abs(Math.sin(T * 12)) * .3 : tire ? .22 : ctx.danger ? .3 : 0; this.ouv = amort(this.ouv, cri, 18, dt);
    const om = this.ouv > .06 ? 1 : 1e-3; this.trou.scale.set((.075 + this.ouv * .055) * om, (.02 + this.ouv * .125) * om, .045 * om); this.langue.scale.set((.05 + this.ouv * .03) * om, (.012 + this.ouv * .045) * om, .03 * om); this.langue.position.set(0, -this.ouv * .055, .022); this.sourire.scale.setScalar(this.ouv <= .06 ? 1 : 1e-3);
    // gel
    this.gel.value = amort(this.gel.value, e.fige ? 1 : (e.gel || 0) * .75, 9, dt); this.bloc.visible = !!e.fige; if (e.fige) { const f = 1 + Math.max(0, 1 - (e.gel || 0)) * .02 * Math.sin(T * 40); this.bloc.scale.setScalar(f); } this.eclat.value = amort(this.eclat.value, e.chaud > 0 ? .55 + .25 * Math.sin(T * 8) : 0, 8, dt);
    // jauge
    const u = this.jauge.material.uniforms; u.v.value = e.chaud > 0 ? 1 : e.force; const vois = prise && ctx.actif !== false && (e.force < .62 || (ctx.poids && e.force < .9)) ? 1 : 0; u.o.value = amort(u.o.value, vois, 12, dt); this.jauge.visible = u.o.value > .02; this.jauge.position.set(e.x + this.cote * .1, e.y + R.main + .75, 2.2);
  }
  atterrir(f = 1) { this.vet -= 3.2 * f; } elan() { this.vet += 3; this.cote = -this.cote; }
}

/* ---------- corde ---------- */
export class Corde {
  constructor(scene, c1, c2) {
    this.N = 22; this.K = 7; const n = (this.N + 1) * this.K; this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.no = new Float32Array(n * 3); const uv = new Float32Array(n * 2), id = [];
    for (let i = 0; i <= this.N; i++) for (let k = 0; k < this.K; k++) { uv[(i * this.K + k) * 2] = i / this.N; uv[(i * this.K + k) * 2 + 1] = k / this.K; if (i < this.N) { const a = i * this.K + k, b = i * this.K + (k + 1) % this.K; id.push(a, b, a + this.K, b, b + this.K, a + this.K); } }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('normal', new THREE.BufferAttribute(this.no, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(id);
    this.u = { uA: { value: new THREE.Color(c1) }, uB: { value: new THREE.Color(c2) }, uTen: { value: 0 }, uL: { value: 5 } };
    const m = new THREE.MeshStandardMaterial({ roughness: .85 }); m.defines = { USE_UV: '' }; m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; uniform vec3 uA,uB; uniform float uTen,uL;').replace('#include <color_fragment>', 'float tr=fract(vR.x*uL*3.2+vR.y); vec3 k=mix(uA,uB,smoothstep(.42,.58,vR.x)); k=mix(k,vec3(1.,.97,.9),step(.62,tr)); k=mix(k,vec3(1.,.22,.15),uTen*.55); k*=.62+.38*smoothstep(0.,.18,abs(fract(vR.x*uL*6.4+vR.y*2.)-.5)*2.); diffuseColor.rgb=k;'); };
    this.m = new THREE.Mesh(this.geo, m); this.m.castShadow = true; this.m.frustumCulled = false; scene.add(this.m); this.scene = scene; this.n = Array.from({ length: this.N + 1 }, () => ({ p: new THREE.Vector3(), o: new THREE.Vector3() })); this.init = false; this.vib = 0;
  }
  retirer() { this.scene.remove(this.m); this.geo.dispose(); }
  maj(a, b, dt, vent = 0, sol = -1e9) {
    const N = this.N, L = this.n, d = a.distanceTo(b), long = Math.max(d, R.repos + .2), seg = long / N; if (!this.init || L[0].p.distanceTo(a) > 6) { L.forEach((n, i) => { n.p.lerpVectors(a, b, i / N); n.o.copy(n.p); }); this.init = true; }
    const h = Math.min(dt, .033); for (let i = 1; i < N; i++) { const n = L[i], vx = (n.p.x - n.o.x) * .985, vy = (n.p.y - n.o.y) * .985, vz = (n.p.z - n.o.z) * .95; n.o.copy(n.p); n.p.x += vx + vent * .25 * h * h; n.p.y += vy - 20 * h * h; n.p.z += vz; if (n.p.z < 1.0) n.p.z = 1.0; if (n.p.y < sol) n.p.y = sol; }
    for (let it = 0; it < 14; it++) { L[0].p.copy(a); L[N].p.copy(b); for (let i = 0; i < N; i++) { const p = L[i].p, q = L[i + 1].p, x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, l = Math.hypot(x, y, z) || 1e-5, e = (l - seg) / l * .5; if (l > seg) { p.x += x * e; p.y += y * e; p.z += z * e; q.x -= x * e; q.y -= y * e; q.z -= z * e; } } } for (let i = 1; i < N; i++) if (L[i].p.y < sol) L[i].p.y = sol; L[0].p.copy(a); L[N].p.copy(b);
    const ten = this.ten = borne((d - R.repos) / (R.max - R.repos), 0, 1); this.u.uTen.value = doux(.25, 1, ten); this.u.uL.value = long; const r = .068 * (1 - ten * .22), T = horloge.value;
    for (let i = 0; i <= N; i++) { const p = L[i].p, q = L[Math.min(N, i + 1)].p, o = L[Math.max(0, i - 1)].p; tmp.subVectors(q, o).normalize(); const ux = -tmp.y, uy = tmp.x, ul = Math.hypot(ux, uy) || 1, nx = ux / ul, ny = uy / ul; const vb = ten > .5 ? Math.sin(T * 70 + i) * .018 * ten * Math.sin(i / N * Math.PI) : 0;
      for (let k = 0; k < this.K; k++) { const an = k / this.K * 6.2832, c = Math.cos(an), s = Math.sin(an), j = (i * this.K + k) * 3; this.no[j] = nx * c; this.no[j + 1] = ny * c; this.no[j + 2] = s; this.p[j] = p.x + nx * (c * r + vb); this.p[j + 1] = p.y + ny * (c * r + vb); this.p[j + 2] = p.z + s * r; } }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

/* ---------- particules ---------- */
export class Particules {
  constructor(scene, n = 520) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ v: 0 })); const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3).fill(-999); this.c = new Float32Array(n * 4); this.s = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 1));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uE: { value: 800 } }, vertexShader: 'attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float uE; void main(){vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS*uE/-m.z;}', fragmentShader: 'varying vec4 vC; void main(){ vec2 u=gl_PointCoord*2.-1.; float r=length(u); if(r>1.) discard; float l=.80+.28*(-u.y*.7-u.x*.4); gl_FragColor=vec4(vC.rgb*l,vC.a*smoothstep(1.,.72,r));\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 9; scene.add(this.m); this.k = new THREE.Color();
  }
  un(x, y, z, vx, vy, vz, vie, t, c, gr = 12, a = 1) { const i = this.i = (this.i + 1) % this.n, d = this.d[i]; d.v = d.v0 = vie; d.x = vx; d.y = vy; d.z = vz; d.g = gr; d.a = a; this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.s[i] = d.t = t; this.k.set(c); this.c[i * 4] = this.k.r; this.c[i * 4 + 1] = this.k.g; this.c[i * 4 + 2] = this.k.b; this.c[i * 4 + 3] = a; }
  gerbe(x, y, n, c, { v = 4, t = .22, vie = .7, g = 12, z = 1.1, vx = 0, vy = 0 } = {}) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * v; this.un(x + Math.cos(a) * .15, y + Math.sin(a) * .15, z, Math.cos(a) * r + vx, Math.sin(a) * r + vy, Math.random() * 2.5, vie * (.6 + Math.random() * .7), t * (.5 + Math.random()), Array.isArray(c) ? c[k % c.length] : c, g); } }
  maj(dt) { for (let i = 0; i < this.n; i++) { const d = this.d[i]; if (d.v <= 0) { if (this.p[i * 3 + 1] > -900) this.p[i * 3 + 1] = -999; continue; } d.v -= dt; d.y -= d.g * dt; const f = 1 - 1.6 * dt; d.x *= f; d.y *= f; d.z *= f; this.p[i * 3] += d.x * dt; this.p[i * 3 + 1] += d.y * dt; this.p[i * 3 + 2] += d.z * dt; const u = Math.max(0, d.v / d.v0); this.c[i * 4 + 3] = d.a * Math.min(1, u * 2.2); this.s[i] = d.t * (.45 + .55 * u); } for (const a of ['position', 'aC', 'aS']) this.g.attributes[a].needsUpdate = true; }
}
export class Neige {
  constructor(scene, n = 420) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.u = { t: horloge, uC: { value: new THREE.Vector3() }, uE: { value: 800 }, uV: { value: 0 }, uD: { value: 0 }, uQ: { value: .5 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'uniform float t,uE,uD,uQ; uniform vec3 uC; varying float a; void main(){ vec3 B=vec3(26.,34.,16.); vec3 p=position*B; p.y-=t*(1.6+position.x*1.6); p.x+=uD+sin(t*.9+position.y*20.)*.5; p.xy=mod(p.xy-uC.xy,B.xy)-B.xy*.5+uC.xy; p.z=position.z*15.-4.; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=(.07+.13*fract(position.x*37.))*uE/-m.z; a=(.35+.65*fract(position.y*53.))*step(fract(position.z*91.),uQ); }', fragmentShader: 'varying float a; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(1.,1.,1.,a*smoothstep(1.,.3,r)*.9); }' })); this.m.frustumCulled = false; this.m.renderOrder = 10; scene.add(this.m);
  }
  maj(cam, dt, vent, q) { this.u.uC.value.set(cam.position.x, cam.position.y, 0); this.u.uD.value += vent * dt * 1.5; this.u.uQ.value = q; }
}

/* ---------- objets posés dans le monde ---------- */
function fondre(src, dest) {
  src.updateMatrixWorld(true); const par = new Map(); src.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (!par.has(o.material)) par.set(o.material, []); par.get(o.material).push(g); });
  for (const [m, l] of par) { const M = new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], m); M.castShadow = M.receiveShadow = true; M.userData.fondu = 1; dest.add(M); }
}
const liberer = g => g.traverse(o => { if (o.userData.fondu) o.geometry.dispose(); });
export class Objets {
  constructor(scene, monde) { this.scene = scene; this.monde = monde; this.lots = new Map(); this.anim = []; }
  vider() { for (const L of this.lots.values()) { this.scene.remove(L.g); liberer(L.g); } this.lots.clear(); }
  poser(T) {
    const m = this.monde, g = new THREE.Group(), fixe = new THREE.Group(), L = { g, objets: new Map(), glacons: new Map(), boucs: new Map(), lueurs: [] };
    T.corniches.forEach((c, i) => {
      if (c.refuge !== undefined) this.refuge(g, c, L, fixe); else { const o = piece('decors', 'corniche' + (Math.floor(hacher(T.k, i, 9) * 3))); o.position.set(c.x, c.y - .02, .22); o.scale.set(c.w * .98, .85, .72); fixe.add(o); }
    });
    for (const s of T.sapins) { const o = piece('decors', 'sapin'); o.position.set(s.x, s.y - .05, .15); o.scale.setScalar(s.e * 1.15); o.rotation.y = s.x * 9; fixe.add(o); }
    for (const s of T.glacons) { const o = piece('decors', 'glacon'); o.position.set(s.x, s.y + .15, .75); o.scale.setScalar(s.e * 1.12); g.add(o); L.glacons.set(s.id, o); }
    for (const b of T.boucs) { const o = piece('decors', 'bouc'); o.position.set(b.x, b.y, .45); o.scale.setScalar(.95); o.userData.s = 1; g.add(o); L.boucs.set(b.id, o); }
    for (const q of T.objets) { const o = piece('decors', q.type); o.position.set(q.x, q.y, 1.05); o.scale.setScalar(q.type === 'thermos' ? 1.35 : 1.35); g.add(o); L.objets.set(q.id, { o, q }); }
    const b = m.biome(T.y0 + 5); if (b === 3 || b === 5) for (let i = 0; i < 7; i++) { const x = m.centre(T.y0) + (hacher(T.k, i, 51) - .5) * 9, y = T.y0 + hacher(T.k, i, 52) * 20; if (m.champ(x, y) < .7) continue; const o = piece('decors', 'cristal'); o.position.set(x, y, .12); o.rotation.set(1.15, hacher(T.k, i, 53) * 6, 0); o.scale.setScalar(.7 + hacher(T.k, i, 54) * .9); fixe.add(o); }
    if (T.k === 7) { for (let e = 0; e < 40; e++) { const y = T.y0 + 3 + hacher(e, 1, m.graine) * 13, x = m.centre(y) + (hacher(e, 2, m.graine) - .5) * 4; if (m.champ(x, y) > 1.3 && m.champ(x + 1.5, y) > .5 && m.champ(x - 1.5, y + 1.5) > .5) { const o = piece('decors', 'mammouth'); o.scale.setScalar(.92); o.position.set(x, y - 1, -.15); o.rotation.y = .25; o.traverse(q => { if (q.isMesh) { q.material = mMammouth; } }); const bl = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), mGlace); bl.position.set(x + .3, y + .55, .1); bl.scale.set(3.1, 2.1, 1.15); g.add(o, bl); break; } } }
    fondre(fixe, g); this.scene.add(g); this.lots.set(T.k, L); return L;
  }
  refuge(g, c, L, fixe) {
    const r = c.refuge, x = c.x, y = c.y; const n = r === 0 ? 5 : 3;
    for (let i = 0; i < n; i++) { const o = piece('decors', 'corniche' + (i % 3)); const u = (i - (n - 1) / 2) / ((n - 1) / 2 || 1); o.position.set(x + u * (c.w - 1.7), y - .02 - Math.abs(u) * .05, .5 - Math.abs(u) * .18); o.scale.set(2.15, 1.25, 1.35); fixe.add(o); }
    const h = piece('decors', 'refuge'); h.scale.setScalar(r === 5 ? .001 : 1.02); h.position.set(x + (r % 2 ? 2.2 : -2.3), y - .02, -.75); fixe.add(h);
    for (const [dx, e] of r === 0 ? [[4.4, 1.25], [5.9, .9], [-5.3, 1.1], [-6.8, .8], [2.9, .75]] : [[r % 2 ? -3.4 : 3.5, .85]]) { if (r === 5) break; const s = piece('decors', 'sapin'); s.position.set(x + dx, y - .05, -.35 + (dx * 7 % 1) * .4); s.scale.setScalar(e); s.rotation.y = dx; fixe.add(s); }
    const pan = panneau(r); pan.position.set(x + (r === 0 ? 1.6 : r % 2 ? -1.6 : 1.7), y, .46); g.add(pan);
    if (r === 5) { const d = piece('decors', 'drapeau'); d.position.set(x, y, .25); d.scale.setScalar(1.25); g.add(d); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.35, 16, 8), new THREE.MeshStandardMaterial({ map: textureDrapeau(), side: THREE.DoubleSide, roughness: .8 })); f.castShadow = true; f.userData.drapeau = 1; f.position.set(x + 1.2, y + 3.35, .25); g.add(f); L.drapeau = f; }
  }
  maj(p, dt, y, occupe) {
    const m = this.monde, t = horloge.value, neuf = this.lots.size === 0; if (!occupe || neuf) for (const T of m.autour(y, 20, 34)) if (!this.lots.has(T.k)) { this.poser(T); if (!neuf) break; } for (const [k, L] of this.lots) if (Math.abs(k * 20 + 10 - y) > 60) { this.scene.remove(L.g); liberer(L.g); this.lots.delete(k); }
    for (const [k, L] of this.lots) { const T = m.tranche(k);
      for (const [id, { o, q }] of L.objets) { const v = !p.pris.has(id); if (o.visible && !v) o.visible = false; if (v) { o.visible = true; o.rotation.y = Math.sin(t * 1.7 + q.x) * .5; o.position.y = q.y + Math.sin(t * 2.1 + q.x * 3) * .10; } }
      for (const s of T.glacons) { const o = L.glacons.get(s.id), q = p.tombes.get(s.id); if (!q) { o.position.set(s.x, s.y + .15, .75); o.visible = true; continue; } if (q.mort) { o.visible = false; continue; } const u = p.t - q.t; o.visible = true; if (u < .75) { o.position.x = s.x + Math.sin(t * 70) * .05; } else { o.position.set(s.x, q.y + 1.2, 1.0); } }
      for (const b of T.boucs) { const o = L.boucs.get(b.id), q = p.boucsT.get(b.id) || {}; let pr = null, dm = 5; for (const a of p.g) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < dm) { dm = d; pr = a; } } if (pr) o.userData.s = pr.x >= b.x ? 1 : -1; const coup = q.coup ? p.t - q.coup : 9; const prep = q.t && p.t - (q.vu || 0) < .2 ? 1 : 0; const cible = o.userData.s > 0 ? 0 : Math.PI; o.rotation.y += Math.atan2(Math.sin(cible - o.rotation.y), Math.cos(cible - o.rotation.y)) * Math.min(1, dt * 10); const av = coup < .3 ? Math.sin(coup / .3 * Math.PI) * .7 : prep ? -.18 : 0; o.position.x = b.x + av * o.userData.s; o.position.y = b.y + Math.abs(Math.sin(t * 2 + b.x)) * .03 + (prep ? Math.abs(Math.sin(t * 30)) * .07 : 0); o.rotation.z = (coup < .3 ? -.25 : prep ? -.18 : 0) * 1; }
      if (L.drapeau) { const a = L.drapeau.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) + 1.15; a.setZ(i, Math.sin(x * 3.2 - t * 7) * .16 * x); } a.needsUpdate = true; L.drapeau.geometry.computeVertexNormals(); }
    }
  }
}
function toile(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
import { nomRefuge, ETAGE } from './monde.js';
function panneau(r) {
  const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, 2.3, 8), new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: .9 })); p.position.y = 1.0; p.castShadow = true; g.add(p);
  const plaque = (y, txt, sous, sens, fond, encre) => { const t = toile(512, 150, x => { x.fillStyle = fond; x.beginPath(); if (sens > 0) { x.moveTo(6, 6); x.lineTo(430, 6); x.lineTo(506, 75); x.lineTo(430, 144); x.lineTo(6, 144); } else { x.moveTo(506, 6); x.lineTo(82, 6); x.lineTo(6, 75); x.lineTo(82, 144); x.lineTo(506, 144); } x.closePath(); x.fill(); x.lineWidth = 8; x.strokeStyle = encre; x.stroke(); x.fillStyle = encre; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 58px "Barlow Semi Condensed", sans-serif'; x.fillText(txt, 256 - sens * 14, sous ? 54 : 78, 400); if (sous) { x.font = '700 40px "Barlow Semi Condensed", sans-serif'; x.fillText(sous, 256 - sens * 14, 108, 400); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.75, .515), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .4, roughness: .7, side: THREE.DoubleSide })); m.position.set(sens * .22, y, .09); m.rotation.z = (y * 7 % 1 - .5) * .08; m.castShadow = true; g.add(m); };
  if (r === 0) { plaque(1.86, 'SOMMET', '500 m', 1, '#ffd21f', '#1b2350'); plaque(1.28, 'CANAPÉ', '2 min', -1, '#ffffff', '#1b2350'); } else if (r >= 5) plaque(1.6, r === 5 ? 'LE CIEL' : nomRefuge(r).toUpperCase(), r === 5 ? 'tout droit' : r * ETAGE + ' m', 1, '#ffd21f', '#1b2350'); else { plaque(1.86, 'SOMMET', (5 - r) * ETAGE + ' m', 1, '#ffd21f', '#1b2350'); plaque(1.28, nomRefuge(r).toUpperCase().replace('REFUGE ', ''), r * ETAGE + ' m', -1, '#ffffff', '#1b2350'); }
  return g;
}
function textureDrapeau() { return toile(512, 300, x => { x.fillStyle = '#e8372c'; x.fillRect(0, 0, 512, 300); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#1b2350'; x.font = '800 120px "Barlow Semi Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('ON TIENT !', 256, 238, 480); }); }
