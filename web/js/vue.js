// Assemble le rendu : caméra, lumière, décor, acteurs. Ne connaît pas les règles, il montre des états.
import * as THREE from 'three';
import { Paroi, Horizon, Brume, ambiance, horloge, lum } from './decor.js';
import { charger, Grimpeur3D, Corde, Particules, Neige, Objets, PERSOS, echauffement } from './acteurs.js';
import { borne, mel, doux } from './hasard.js';
import { R } from './partie.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Vue {
  constructor(canvas) {
    this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 1, 900); this.cam.position.set(0, 6, 40); this.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.1e6 / (innerWidth * innerHeight || 1))));
    this.soleil = new THREE.DirectionalLight('#fff', 3); this.soleil.castShadow = true; const s = this.soleil.shadow; s.mapSize.set(1024, 1024); s.camera.near = 1; s.camera.far = 70; s.camera.left = -13; s.camera.right = 13; s.camera.top = 17; s.camera.bottom = -17; s.bias = -.0012; s.normalBias = .045; this.scene.add(this.soleil, this.soleil.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#88a', 1.3); this.scene.add(this.hemi);
    this.feu = new THREE.PointLight('#ffb35a', 0, 16, 1.6); this.scene.add(this.feu);
    this.acteurs = []; this.cordes = []; this.secousse = 0; this.zoom = 1; this.cy = 6; this.cx = 0; this.H = 20; this.haut = 0; this.apercus = []; this.dt60 = 1 / 60; this.lent = 0; this.taille();
  }
  async init(suivi) {
    const L = new THREE.TextureLoader(), tx = async n => { const t = await L.loadAsync(new URL('../assets/' + n, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const [roche, glace] = await Promise.all([tx('roche.jpg'), tx('glace.jpg'), charger(suivi)]); this.tx = { roche, glace };
    this.horizon = new Horizon(this.scene); this.brume = new Brume(this.scene); this.part = new Particules(this.scene); this.neige = new Neige(this.scene);
    this.points = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true, opacity: .95 }), 64); this.points.renderOrder = 18; this.points.frustumCulled = false; this.points.count = 0; this.scene.add(this.points); for (let i = 0; i < 64; i++) this.points.setColorAt(i, new THREE.Color('#fff'));
  }
  // prépare tous les programmes graphiques et les textures pendant l'écran de chargement
  chauffer(partie) {
    const g = echauffement(), as = Object.keys(PERSOS).map((c, i) => { const a = new Grimpeur3D(this.scene, c, i); a.bloc.visible = true; a.g.position.set(i * 2 - 4, 4, 1); a.jauge.visible = true; return a; }); this.monter(partie, ['momo', 'zaza']); g.position.y = this.cy; this.scene.add(g); this.points.count = 1; const cull = []; g.traverse(o => { cull.push([o, o.frustumCulled]); o.frustumCulled = false; });
    this.rendre(partie.g, { brume: this.cy - 6, dt: 1 / 60 }); this.points.count = 1; this.r.shadowMap.needsUpdate = true; this.r.render(this.scene, this.cam); this.scene.remove(g); as.forEach(a => a.retirer()); this.demonter();
  }
  taille() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (w === this.w && h === this.h && this.dprv === this.dpr) return; this.w = w; this.h = h; this.dprv = this.dpr; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const e = h * this.dpr / (2 * Math.tan(this.cam.fov * Math.PI / 360)); if (this.part) { this.part.m.material.uniforms.uE.value = e; this.neige.u.uE.value = e; } this.uE = e;
  }
  monter(partie, persos) {
    this.demonter(); this.p = partie; this.paroi = new Paroi(this.scene, partie.monde, this.tx); this.objets = new Objets(this.scene, partie.monde); this.acteurs = persos.map((c, i) => new Grimpeur3D(this.scene, c, i)); this.cles = persos;
    for (let i = 0; i < persos.length - 1; i++) this.cordes.push(new Corde(this.scene, PERSOS[persos[i]].c, PERSOS[persos[i + 1]].c)); this.cy = partie.departY + 4; this.cx = partie.monde.centre(partie.departY); this.H = this.hauteur(partie.g); if (this.part) { this.part.m.material.uniforms.uE.value = this.uE; this.neige.u.uE.value = this.uE; } this.paroi.maj(this.cy); this.r.shadowMap.needsUpdate = true;
  }
  demonter() { this.paroi?.vider(); this.objets?.vider(); this.acteurs.forEach(a => a.retirer()); this.cordes.forEach(c => c.retirer()); this.acteurs = []; this.cordes = []; this.paroi = null; }
  hauteur(g) { return 18.5 + (g.length - 2) * 1.6; }
  projeter(x, y, z = 1) { const v = V(x, y, z).project(this.cam); return { x: (v.x * .5 + .5) * this.w, y: (-v.y * .5 + .5) * this.h, vu: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }; }
  // g : états à afficher ; o : { brume, dt, decal, cible, zoom, visees, locaux }
  rendre(g, o) {
    this.taille(); const dt = o.dt, p = this.p; horloge.value += dt; const ys = g.map(a => a.y), xs = g.map(a => a.x), vivants = g.filter(a => !a.fige), base = vivants.length ? vivants : g, hy = Math.max(...base.map(a => a.y)), my = base.reduce((s, a) => s + a.y, 0) / base.length, mx = base.reduce((s, a) => s + a.x, 0) / base.length;
    const c = o.cible, larg = Math.max(...xs) - Math.min(...xs), haut = Math.max(...ys) - Math.min(...ys); let H = Math.max(this.hauteur(g), haut + 9, (larg + 4.5) / Math.min(1, this.cam.aspect)); if (o.zoom) H = o.zoom; if (this.cam.aspect < .5 && !o.zoom) H += 1.2;
    let ty = c ? c.y : hy * .55 + my * .45 + 1.6 - (o.decal || 0) * H, tx = c ? c.x : mx * .82 + p.monde.centre(my) * .18; if (!c) ty = Math.max(ty, p.departY + H * .5 - 3.4 - (o.decal || 0) * H * .4);
    const k = 1 - Math.exp(-(c ? 7 : 4.2) * dt), k2 = 1 - Math.exp(-(c ? 6 : 2.4) * dt); this.cy += (ty - this.cy) * k; this.cx += (tx - this.cx) * k; this.H += (H - this.H) * k2; this.secousse = Math.max(0, this.secousse - dt * 2.6); const se = this.secousse * this.secousse * .5, T = horloge.value, d = this.H / 2 / Math.tan(this.cam.fov * Math.PI / 360);
    this.cam.position.set(this.cx + Math.sin(T * .23) * .35 + Math.sin(T * 61) * se, this.cy - 1.4 + Math.sin(T * 53 + 2) * se, d); this.cam.lookAt(this.cx + Math.sin(T * 47) * se * .6, this.cy + .25, 0); this.cam.rotation.z += Math.sin(T * 39) * se * .02;
    const alt = this.cy, a = this.amb = ambiance(Math.max(0, alt)); this.soleil.color.copy(a.soleil); this.soleil.intensity = a.fs; this.hemi.color.copy(a.ciel); this.hemi.groundColor.copy(a.sol); this.hemi.intensity = a.fa * 1.25; lum.bord.value.copy(a.ciel); lum.force.value = .95; this.r.toneMappingExposure = a.expo;
    this.soleil.target.position.set(this.cx, this.cy, 0); this.soleil.position.set(this.cx + a.sx * 26, this.cy + a.sy * 30 + 6, 24);
    const occupe = this.paroi.maj(this.cy); this.r.shadowMap.needsUpdate = (this.nImage = (this.nImage || 0) + 1) % 2 === 0; this.paroi.givre.value = o.brume; this.paroi.cb.value.copy(a.brume).multiplyScalar(.8); this.horizon.maj(this.cam, Math.max(0, alt), a); this.brume.maj(o.brume, this.cx, a); this.objets.maj(p, dt, this.cy, occupe);
    const vent = p.monde.vent(my, p.t); this.neige.maj(this.cam, dt, vent * .9 + .4, borne(.25 + p.monde.param(Math.max(0, my), 'vent') * .75, 0, 1));
    const lu = Math.round(alt / 100) * 100, nuit = a.etoiles; this.feu.position.set(p.monde.centre(lu) + ((lu / 100) % 2 ? 2.9 : -1.6), lu + 1.6, 2.2); this.feu.intensity = lu < 500 && Math.abs(alt - lu) < 25 ? 14 + 26 * nuit + Math.sin(T * 9) * 1.5 : 0;
    // acteurs
    g.forEach((e, i) => {
      const A = this.acteurs[i]; if (!A) return; let anc = null, dm = 99; for (const j of [i - 1, i + 1]) { const b = g[j]; if (b && (b.etat === 'prise' || b.etat === 'pose' || b.fige || true) && b.y > e.y) { const q = Math.hypot(b.x - e.x, b.y - e.y); if (q > R.repos - .6 && q < dm) { dm = q; anc = b; } } }
      const poids = [i - 1, i + 1].some(j => g[j] && g[j].etat === 'libre' && g[j].y < e.y - 2 && Math.hypot(g[j].x - e.x, g[j].y - e.y) > R.repos - .5); const autre = g.filter(b => b !== e).sort((u, v) => Math.hypot(u.x - e.x, u.y - e.y) - Math.hypot(v.x - e.x, v.y - e.y));
      const vole = autre.find(b => b.etat === 'libre' && !b.fige), np = Math.max(1, Math.min(5, Math.ceil(dt / .0172))); for (let q = 0; q < np; q++) A.maj(e, Math.min(dt, .08) / np, { ancre: anc, poids, regard: (e.dx || e.dy) && e.etat !== 'libre' ? { x: e.x - e.dx * 7, y: e.y - e.dy * 7 } : vole || autre[0], danger: borne(1 - (e.y - o.brume) / 5, 0, 1), actif: true });
    });
    const at = (i, v) => { const A = this.acteurs[i]; return v.set(A.pos.x - Math.sin(-A.rz) * -.18 + Math.sin(A.ry) * .34, A.pos.y - .17, A.pos.z + .34); };
    this.cordes.forEach((q, i) => { if (this.acteurs[i + 1]) q.maj(at(i, this.v1 ??= V()), at(i + 1, this.v2 ??= V()), dt, vent, g[i].etat === 'pose' && g[i + 1].etat === 'pose' && Math.abs(g[i].y - g[i + 1].y) < .2 ? g[i].y - .86 : -1e9); });
    // trajectoires visées
    let n = 0; const M = this.M4 ??= new THREE.Matrix4(); for (const e of g) if ((e.etat === 'prise' || e.etat === 'pose') && o.visees !== false && e.local) { const m = Math.min(1, Math.hypot(e.dx, e.dy)); if (m < .16) continue; const v = R.elan * (.42 + .58 * m) * (e.glisse ? .8 : 1), l = Math.hypot(e.dx, e.dy), vx = -e.dx / l * v, vy = -e.dy / l * v, col = this.cc ??= new THREE.Color(); col.set(PERSOS[this.cles[e.i]].c).lerp(this.bl ??= new THREE.Color('#fff'), .25); for (let k = 1; k <= 11 && n < 64; k++) { const t = k * .062, x = e.x + vx * t, y = e.y + vy * t - .5 * R.g * t * t, s = .155 * (1 - k * .055) * (.92 + .12 * Math.sin(T * 10 - k)); M.makeScale(s, s, s); M.setPosition(x, y, 1.9); this.points.setMatrixAt(n, M); this.points.setColorAt(n, col); n++; } }
    this.points.count = n; this.points.instanceMatrix.needsUpdate = true; if (this.points.instanceColor) this.points.instanceColor.needsUpdate = true;
    this.part.maj(dt); this.r.render(this.scene, this.cam);
  }
  // traduit un évènement du jeu en effets visibles
  effet(e) {
    const P = this.part, A = this.acteurs[e.i], c = A ? A.P.c : '#fff', neige = ['#ffffff', '#dcecff', '#bcd8ff'];
    switch (e.k) {
      case 'prise': { const f = borne((e.choc || 0) / 14, .3, 1.2); P.gerbe(e.x, e.y + 1.1, 9 + f * 8 | 0, e.glisse ? ['#8fe9ff', '#ffffff', '#37b6f2'] : neige, { v: 3 + f * 3, t: .2, z: .9 }); if (e.glisse) P.gerbe(e.x, e.y + 1.1, 8, ['#fff3a8', '#ffd23f'], { v: 7, t: .09, vie: .35, z: 1 }); this.secousse = Math.min(1, this.secousse + f * .22); A?.elan(); A && (A.cote = -A.cote); break; }
      case 'lance': P.gerbe(e.x, e.y + .2, 12, neige, { v: 3, t: .24, vx: -e.vx * .22, vy: -e.vy * .22, z: 1 }); if (A) A.elan(); break;
      case 'vide': P.gerbe(e.x, e.y + 1.2, 5, ['#ffffff'], { v: 2, t: .12, vie: .3 }); break;
      case 'pose': P.gerbe(e.x, e.y + .05, Math.min(22, 5 + e.dur) | 0, neige, { v: 2 + e.dur * .2, t: .26, vy: 1.2 }); A?.atterrir(borne(e.dur / 12, .2, 1.6)); this.secousse = Math.min(1, this.secousse + e.dur * .018); break;
      case 'friable': case 'casse': P.gerbe(e.x, e.y + .8, 22, ['#fff2d8', '#e8cda8', '#c9a98a'], { v: 4, t: .30, vie: 1 }); this.secousse = Math.min(1, this.secousse + .3); break;
      case 'brise': P.gerbe(e.x, e.y, 26, ['#c9f3ff', '#7fd4ff', '#ffffff'], { v: 7, t: .24, vie: .9 }); this.secousse = 1; break;
      case 'craque': P.gerbe(e.x, e.y, 8, ['#c9f3ff', '#ffffff'], { v: 1.5, t: .14 }); break;
      case 'charge': P.gerbe(e.x + e.s, e.y + 1, 18, ['#ffe08a', '#ffffff', '#ff8a5a'], { v: 7, t: .2, vie: .5, g: 4 }); this.secousse = 1; break;
      case 'objet': P.gerbe(e.x, e.y, 20, e.type === 'thermos' ? ['#ff8a4a', '#ffd23f', '#fff'] : ['#fff', '#ffe98a', '#d8f5c8'], { v: 5, t: .2, g: 2, vie: .9 }); break;
      case 'fige': P.gerbe(e.x, e.y, 26, ['#c9f3ff', '#8fd8ff', '#fff'], { v: 5, t: .24, g: 4 }); this.secousse = Math.min(1, this.secousse + .5); break;
      case 'degele': P.gerbe(e.x, e.y, 34, ['#c9f3ff', '#6fc9ff', '#fff'], { v: 8, t: .26 }); this.secousse = Math.min(1, this.secousse + .4); break;
      case 'refuge': for (let k = 0; k < 70; k++) { const a = Math.random() * 6.28; P.un(this.cx + (Math.random() - .5) * 8, e.r * 100 + 1 + Math.random() * 2, 1.5, Math.cos(a) * 3, 7 + Math.random() * 9, 2, 1.6 + Math.random(), .2 + Math.random() * .14, ['#e8372c', '#ffffff', '#ffd23f', '#38c6ff', '#ff4d97'][k % 5], 11); } break;
      case 'tendue': break;
    }
  }
}
