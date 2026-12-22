// Tout le décor : paroi, ciel, chaîne de montagnes, brume, pièges visibles.
import * as THREE from 'three';
import { Monde, ETAGE, SOMMET, TRANCHE } from './monde.js';
import { bruit, fbm, hacher, borne, mel, doux } from './hasard.js';

const C = h => new THREE.Color(h);
// une ambiance par étage : ciel, lumière, brume, teintes de roche
export const AMBIANCES = [
  { haut: C('#3f7fd0'), mil: C('#8fc3ee'), bas: C('#ffd9c2'), soleil: C('#ffd9a8'), fs: 3.7, ciel: C('#a9cdf5'), sol: C('#8a7fae'), fa: 1.35, sx: -.55, sy: .52, roche: C('#cfcbe4'), roche2: C('#93a3d6'), glace: C('#9fd6f2'), brume: C('#dff0ff'), etoiles: 0, aurore: 0, expo: 1 },
  { haut: C('#1267c4'), mil: C('#4fb4ec'), bas: C('#d5f4ff'), soleil: C('#fff4dc'), fs: 3.3, ciel: C('#9fdcff'), sol: C('#5b8fd0'), fa: 1.35, sx: .5, sy: .62, roche: C('#a6d6f2'), roche2: C('#62a4dc'), glace: C('#7fe3ff'), brume: C('#d6f4ff'), etoiles: 0, aurore: 0, expo: 1 },
  { haut: C('#3d3f78'), mil: C('#7f7fb4'), bas: C('#e9b9bd'), soleil: C('#ffc7a2'), fs: 2.1, ciel: C('#a7a6de'), sol: C('#5a4f80'), fa: 1.45, sx: -.7, sy: .32, roche: C('#aaa2cc'), roche2: C('#7a70a8'), glace: C('#9cc2f0'), brume: C('#cfd0f2'), etoiles: 0, aurore: 0, expo: .98 },
  { haut: C('#070a2c'), mil: C('#17235f'), bas: C('#3f4fa0'), soleil: C('#a9c0ff'), fs: 1.9, ciel: C('#5f7fe0'), sol: C('#3a2470'), fa: 1.25, sx: .45, sy: .7, roche: C('#7f8cd8'), roche2: C('#4d49a8'), glace: C('#6fd0ff'), brume: C('#9fb4ff'), etoiles: 1, aurore: 1, expo: 1.05 },
  { haut: C('#2b3f9e'), mil: C('#f08a78'), bas: C('#ffe08a'), soleil: C('#ffb765'), fs: 3.4, ciel: C('#f7a9b0'), sol: C('#7a4fa0'), fa: 1.2, sx: .8, sy: .22, roche: C('#e0aebb'), roche2: C('#a072b4'), glace: C('#ffd3c2'), brume: C('#ffe3d2'), etoiles: .35, aurore: 0, expo: 1.02 },
  { haut: C('#04041a'), mil: C('#101a52'), bas: C('#4a7fe0'), soleil: C('#ffffff'), fs: 3.2, ciel: C('#6f8fe8'), sol: C('#2a2a70'), fa: 1.0, sx: .4, sy: .5, roche: C('#a5a5dc'), roche2: C('#5f59ac'), glace: C('#bfe8ff'), brume: C('#a9c4ff'), etoiles: 1, aurore: .5, expo: 1.05 },
];
export function ambiance(y) {
  const b = borne(y / ETAGE, 0, 6), i = Math.min(4, Math.floor(b)), t = i === 4 ? doux(1.08, 1.6, b - 4) : doux(.80, 1.0, b - i); const a = AMBIANCES[i], z = AMBIANCES[i + 1], r = {};
  for (const k in a) r[k] = a[k].isColor ? a[k].clone().lerp(z[k], t) : mel(a[k], z[k], t); return r;
}
export const horloge = { value: 0 };
const BRUIT_GLSL = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* ---------- matière partagée : bord de lumière doux ---------- */
export const lum = { bord: { value: C('#cfe6ff') }, force: { value: .5 }, soleil: { value: new THREE.Vector3(0, 1, 0) } };
export function avecBord(m, opts = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uBord = lum.bord; s.uniforms.uForce = lum.force; s.uniforms.uGel = m.userData.gel || { value: 0 }; s.uniforms.uEclat = m.userData.eclat || { value: 0 };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBord;uniform float uForce;uniform float uGel;uniform float uEclat;' + BRUIT_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\n float gris=dot(diffuseColor.rgb,vec3(.3,.5,.2)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.62,.95),vec3(.86,.96,1.),gris*1.3),uGel*.82);')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),${(opts.exp || 2.6).toFixed(1)}); outgoingLight+=uBord*fr*uForce*(.35+.65*clamp(normal.y*.6+.5,0.,1.))*(.25+diffuseColor.rgb)*${(opts.k || 1).toFixed(2)}; outgoingLight+=uEclat*(fr*vec3(1.,.55,.15)*1.6+diffuseColor.rgb*.12);\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'bord' + (opts.exp || '') + (opts.k || ''); return m;
}

/* ---------- la paroi ---------- */
const PAS = .27, NX = 72, X0 = -NX * PAS / 2;
const cVerglas = C('#19b6f2'), cVerglas2 = C('#0a6fd6'), cFri = C('#fff2d8'), cFri2 = C('#c9a98a'), cNeige = C('#f8fbff'), cNeigeO = C('#a9c4f0');
export class Paroi {
  constructor(scene, monde, textures) {
    this.scene = scene; this.monde = monde; this.blocs = new Map(); this.file = [];
    this.givre = { value: -100 }; this.cb = { value: C('#fff') };
    const m = this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tRoche: { value: textures.roche }, tGlace: { value: textures.glace }, uBord: lum.bord, uForce: lum.force, uT: horloge, uGivre: this.givre, uCouleurBrume: this.cb });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSol; varying vec3 vSol; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSol=aSol; vP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSol; varying vec3 vP; uniform sampler2D tRoche; uniform sampler2D tGlace; uniform vec3 uBord; uniform float uForce; uniform float uT; uniform float uGivre; uniform vec3 uCouleurBrume; float gN; vec3 dR; vec3 dG;' + BRUIT_GLSL)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 q=vP.xy+vP.z*vec2(.35,.55); dR=texture2D(tRoche,q*.135).rgb; dG=texture2D(tGlace,q*.10).rgb; vec3 fin=texture2D(tRoche,q*.42+.3).rgb;
          float verg=smoothstep(.46,.56,vSol.x), fri=smoothstep(.44,.60,vSol.y+(dG.b-.4)*.12), ng=clamp(vSol.z,0.,1.);
          float bordN=ng+(dR.b-.5)*.30*(1.-abs(ng*2.-1.)); gN=smoothstep(.34,.72,bordN);
          vec3 roc=diffuseColor.rgb*(.76+.50*dR.b)*(.92+.16*fin.b);
          vec3 nei=mix(vec3(.66,.77,.95),vec3(.97,.985,1.),clamp(.55+.9*(dG.r-.5)+.5*(ng-.5),0.,1.));
          vec3 gl=mix(vec3(.015,.27,.72),vec3(.10,.72,.98),clamp(dG.b*.9+dR.b*.35,0.,1.)); gl=mix(gl,vec3(.86,.98,1.),smoothstep(.55,.95,dG.b)*.8);
          float cr=smoothstep(.50,.36,dR.b)*smoothstep(.55,.42,fin.b+.08); vec3 fr=mix(vec3(1.,.93,.80),vec3(.45,.30,.26),cr); fr*=.82+.3*fin.b;
          vec3 c=mix(roc,nei,gN); c=mix(c,fr,fri*(1.-verg)); c=mix(c,gl,verg);
          float gv=smoothstep(3.2,-1.,vP.y-uGivre+ (dR.b-.5)*3.); c=mix(c,vec3(.80,.92,1.),gv*.65);
          diffuseColor.rgb=c; gN=max(gN*(1.-verg),0.);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness; roughnessFactor=mix(roughnessFactor,.12,verg); roughnessFactor=mix(roughnessFactor,.9,gN);')
        .replace('#include <normal_fragment_maps>', `vec2 dn=(dR.rg*2.-1.)*mix(1.0,.12,max(gN,verg))+(fin.rg*2.-1.)*mix(.35,.05,max(gN,verg))+(dG.rg*2.-1.)*mix(.05,.45,max(gN,verg)); vec3 T=normalize(vec3(1.,0.,0.)-normal*normal.x), Bn=normalize(vec3(0.,1.,0.)-normal*normal.y); normal=normalize(normal-T*dn.x*.62-Bn*dn.y*.62);`)
        .replace('#include <opaque_fragment>', `float ff=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
          outgoingLight+=uBord*ff*uForce*.55*(.3+diffuseColor.rgb);
          vec3 vv=normalize(vViewPosition); vec2 ce=vP.xy*7.; vec2 ci=floor(ce); float ecl=h21(ci+floor(vv.xy*50.)); outgoingLight+=vec3(1.)*step(.990,ecl)*smoothstep(.22,.0,length(fract(ce)-.5))*max(gN,verg)*1.2;
          outgoingLight+=verg*vec3(.05,.30,.50)*(.35+.65*ff);
          float lueur=verg*smoothstep(.985,1.,sin((vP.x*.6+vP.y)*.55-uT*1.1)); outgoingLight+=lueur*vec3(.5,.8,.9);
          float dansB=smoothstep(2.4,-3.5,vP.y-uGivre); outgoingLight=mix(outgoingLight,uCouleurBrume,dansB*.80);
          #include <opaque_fragment>`);
    };
  }
  relief(x, y, verg, fri) {
    const s = this.monde.graine;
    let r = (1 - Math.abs(bruit(x * .42, y * .30, s + 31) * 2 - 1)) * .85 + (bruit(x * .95 + 7, y * .8, s + 32) - .5) * .62 + (bruit(x * 2.3, y * 2.1, s + 33) - .5) * .20;
    return mel(r, .32 + (bruit(x * .5, y * .5, s + 34) - .5) * .35, Math.max(verg, fri * .5));
  }
  profondeur(x, y, f, v, fr) {
    const b = borne(f / 1.25, 0, 1), arr = Math.sqrt(1 - (1 - b) * (1 - b)); const r = Math.round(y / ETAGE) * ETAGE, dy = y - r; let creux = 0; if (dy > -1 && dy < 6.5 && r >= 0) { const hx = this.monde.centre(r) + ((r / ETAGE) % 2 ? 2.2 : -2.3); creux = 3.4 * doux(-.9, .1, dy) * (1 - doux(4.2, 6.2, dy)) * (1 - doux(1.9, 3.0, Math.abs(x - hx))); }
    return -3.1 * (1 - arr) + this.relief(x, y, v, fr) * arr - .35 - creux;
  }
  construire(k) {
    const m = this.monde, y0 = k * TRANCHE, NY = Math.round(TRANCHE / PAS), py = TRANCHE / NY, W = NX + 3, H = NY + 3, cx = Math.round(m.centre(y0 + 10) / PAS) * PAS;
    const P = new Float32Array(W * H * 3), F = new Float32Array(W * H), S = new Float32Array(W * H * 3);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let x = cx + X0 + (i - 1) * PAS, y = y0 + (j - 1) * py; const o = j * W + i; let f = m.champ(x, y); F[o] = f;
      if (f < 0 && f > -PAS * 7) { const e = .08, gx = (m.champ(x + e, y) - f) / e, gy = (m.champ(x, y + e) - f) / e, g2 = gx * gx + gy * gy + 1e-4, L = Math.min(1, PAS * 1.2 * Math.sqrt(g2) / -f); x -= f * gx / g2 * L; y -= f * gy / g2 * L; }
      const c = f > -.5, v = c ? borne(.5 + m.verglasV(x, y) * 5, 0, 1) : 0, fr = c ? borne(.5 + m.friableV(x, y) * 5, 0, 1) : 0; S[o * 3] = v; S[o * 3 + 1] = fr;
      P[o * 3] = x; P[o * 3 + 1] = y; P[o * 3 + 2] = f <= 0 ? -3.35 : this.profondeur(x, y, f, v, fr);
    }
    const pos = [], nor = [], col = [], sol = [], idx = [], id = new Int32Array(W * H).fill(-1), n = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), a = ambiance(y0 + 10), c = new THREE.Color();
    const prend = (i, j) => {
      const o = j * W + i; if (id[o] >= 0) return id[o]; const r = id[o] = pos.length / 3; const g = (a, b) => (a.set(P[b * 3], P[b * 3 + 1], P[b * 3 + 2]));
      g(u, o + 1).sub(g(n, o - 1)); g(w, o + W).sub(g(n, o - W)); n.crossVectors(u, w).normalize(); if (n.z < 0) n.negate();
      const x = P[o * 3], y = P[o * 3 + 1], z = P[o * 3 + 2]; pos.push(x, y, z); nor.push(n.x, n.y, n.z);
      const amb = ambiance(y), t = bruit(x * .22 + 5, y * .34, m.graine + 41), creux = borne(.80 + z * .34, .36, 1.10);
      c.copy(amb.roche2).lerp(amb.roche, borne(t * 1.25 - .1, 0, 1)); const gl = m.param(y, 'verglas') > .2 ? .35 : 0; c.lerp(amb.glace, gl * bruit(x * .3, y * .12, m.graine + 42)); c.multiplyScalar(creux * (1.02 - .12 * Math.abs(n.x)));
      col.push(c.r, c.g, c.b);
      const g2 = (a, b) => a.set(P[b * 3], P[b * 3 + 1], P[b * 3 + 2]), i0 = Math.max(0, i - 2), i1 = Math.min(W - 1, i + 2), j0 = Math.max(0, j - 2), j1 = Math.min(H - 1, j + 2); g2(u, j * W + i1).sub(g2(n, j * W + i0)); g2(w, j1 * W + i).sub(g2(n, j0 * W + i)); n.crossVectors(u, w).normalize(); if (n.z < 0) n.negate();
      let ne = doux(.16, .58, n.y + (bruit(x * .4, y * .4, m.graine + 43) - .5) * .16); const env = bruit(x * .14, y * .17, m.graine + 44); ne = Math.max(ne, doux(.60, .95, env) * .62);
      sol.push(S[o * 3], S[o * 3 + 1], ne); return r;
    };
    for (let j = 1; j <= NY; j++) for (let i = 1; i < W - 2; i++) {
      const o = j * W + i; if (F[o] <= 0 && F[o + 1] <= 0 && F[o + W] <= 0 && F[o + W + 1] <= 0) continue;
      const A = prend(i, j), B = prend(i + 1, j), D = prend(i, j + 1), E = prend(i + 1, j + 1);
      if ((i + j) & 1) idx.push(A, B, E, A, E, D); else idx.push(A, B, D, B, E, D);
    }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setAttribute('aSol', new THREE.Float32BufferAttribute(sol, 3)); G.setIndex(idx); G.computeBoundingSphere();
    const M = new THREE.Mesh(G, this.mat); M.receiveShadow = true; M.castShadow = true; return M;
  }
  maj(y) {
    const a = Math.max(-1, Math.floor((y - 17) / TRANCHE)), b = Math.floor((y + 19) / TRANCHE);
    for (const [k, B] of this.blocs) if (k < a - 1 || k > b + 2) { this.scene.remove(B); B.geometry.dispose(); this.blocs.delete(k); }
    // un seul bloc par image, préparé une tranche à l'avance ; rend vrai si un bloc vient d'être construit
    const neuf = this.blocs.size === 0; let fait = false;
    for (let k = a; k <= b + 1; k++) if (!this.blocs.has(k)) { const B = this.construire(k); this.scene.add(B); this.blocs.set(k, B); fait = true; if (!neuf) return true; } return fait;
  }
  vider() { for (const B of this.blocs.values()) { this.scene.remove(B); B.geometry.dispose(); } this.blocs.clear(); }
}

/* ---------- ciel, montagnes au loin, brume ---------- */
export class Horizon {
  constructor(scene) {
    this.g = new THREE.Group(); scene.add(this.g);
    this.u = { uHaut: { value: C('#fff') }, uMil: { value: C('#fff') }, uBas: { value: C('#fff') }, uSol: { value: C('#fff') }, uS: { value: new THREE.Vector3() }, uE: { value: 0 }, uA: { value: 0 }, uT: horloge, uAlt: { value: 0 } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 d; void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d; uniform vec3 uHaut,uMil,uBas,uSol,uS; uniform float uE,uA,uT,uAlt;${BRUIT_GLSL}
      void main(){ vec3 v=normalize(d); float h=v.y*2.6+.42; vec3 c=mix(uBas,uMil,smoothstep(.10,.62,h)); c=mix(c,uHaut,smoothstep(.55,1.35,h));
        float s=max(dot(v,normalize(uS)),0.); c+=uSol*(pow(s,900.)*3.+pow(s,60.)*.45+pow(s,9.)*.22);
        float nu=fb(vec2(v.x*7./(abs(v.y)+.28)+uT*.008,v.y*13.)); c=mix(c,mix(uBas,vec3(1.),.45),smoothstep(.52,.78,nu)*.34*smoothstep(1.2,.35,h)*(1.-uE*.75));
        vec2 g=v.xy*150.; vec2 i=floor(g); float r=h21(i); vec2 p=fract(g)-.5+vec2(h21(i+3.)-.5,h21(i+7.)-.5)*.6; float tw=.65+.35*sin(uT*(1.5+r*3.)+r*40.); c+=vec3(.9,.95,1.)*uE*step(.93,r)*smoothstep(.16*fract(r*77.)+.05,0.,length(p))*tw*smoothstep(.1,.6,h);
        if(uA>.01){ float x=v.x*4.2; float o=0.; vec3 ac=vec3(0.); for(int k=0;k<3;k++){ float fk=float(k); float w=fb(vec2(x*.8+fk*4.+uT*.05,uT*.06+fk))*1.1; float b=.42+fk*.17+w*.34-.2; float dd=h-b; float a=smoothstep(0.,.03,dd)*exp(-dd*(3.6-fk*.5)); a*=.45+.75*vn(vec2(x*9.+fk*13.+uT*.35,fk)); ac+=a*mix(vec3(.10,1.,.62),vec3(.75,.22,1.),smoothstep(0.,.42,dd)); } c+=ac*uA*.55; }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); dome.renderOrder = 2; dome.frustumCulled = false; this.g.add(dome);
    // chaîne de montagnes : vrai relief éclairé
    const LX = 150, LZ = 46, larg = 420, prof = 190, G = new THREE.PlaneGeometry(larg, prof, LX, LZ); G.rotateX(-Math.PI / 2); const p = G.attributes.position, col = [];
    const cret = (x, z) => { let a = 0, f = .013, q = 1, t = 0; for (let i = 0; i < 6; i++) { const n = 1 - Math.abs(bruit(x * f + 31 * i, z * f * 1.25, 900 + i) * 2 - 1); a += n * n * q; t += q; f *= 2.05; q *= .48; } return a / t; };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 175; const h = cret(x, z), loin = doux(-85, -190, z); p.setZ(i, z + (hacher(i, 1, 5) - .5) * 2.4); p.setX(i, x + (hacher(i, 2, 5) - .5) * 1.6); p.setY(i, Math.pow(h, 1.7) * (54 + 52 * loin) - 34 + 9 * Math.abs(x) / 210); }
    const H = G.toNonIndexed(); H.computeVertexNormals(); const q = H.attributes.position, nn = H.attributes.normal, c = new THREE.Color();
    for (let i = 0; i < q.count; i += 3) { const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, ny = nn.getY(i), t = doux(-26, 2, y + (hacher(i, 4, 6) - .5) * 9) * doux(.35, .62, ny + .12); c.set(y < -20 ? '#3f6a63' : '#59648f').lerp(cNeige, t); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); }
    H.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.uf = { uBas: this.u.uBas, uMil: this.u.uMil };
    const mm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }); mm.onBeforeCompile = s => { Object.assign(s.uniforms, this.uf); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelViewMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 uBas; uniform vec3 uMil;').replace('#include <opaque_fragment>', 'float at=1.-exp(-max(-vW.z-70.,0.)*.0068); outgoingLight=mix(outgoingLight,mix(uBas,uMil,.45),clamp(at,0.,.93));\n#include <opaque_fragment>'); };
    this.chaine = new THREE.Mesh(H, mm); this.chaine.frustumCulled = false; this.chaine.renderOrder = 1; this.g.add(this.chaine);
    // mer de nuages
    const ng = new THREE.IcosahedronGeometry(1, 1), nm = new THREE.MeshLambertMaterial({ color: '#ffffff', fog: false, transparent: false }); nm.onBeforeCompile = s => { Object.assign(s.uniforms, this.uf); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBas; uniform vec3 uMil;').replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,uBas,.42);\n#include <opaque_fragment>'); };
    const NB = 420; this.nuages = new THREE.InstancedMesh(ng, nm, NB); this.nuages.frustumCulled = false; this.nuages.renderOrder = 1; const M = new THREE.Matrix4();
    for (let i = 0; i < NB; i++) { const j = Math.floor(i / 6), z = -95 - hacher(j, 1, 8) * 150, x = (hacher(j, 2, 8) - .5) * 300 + (hacher(i, 2, 9) - .5) * 26, s = 3.5 + hacher(i, 3, 8) * 7; M.compose(new THREE.Vector3(x, (hacher(i, 4, 8) - .5) * 5, z + (hacher(i, 5, 8) - .5) * 14), new THREE.Quaternion(), new THREE.Vector3(s * 1.25, s * .8, s)); this.nuages.setMatrixAt(i, M); }
    this.g.add(this.nuages);
  }
  maj(cam, alt, a) {
    this.g.position.set(cam.position.x * .96, cam.position.y, 0); const u = this.u; u.uHaut.value.copy(a.haut); u.uMil.value.copy(a.mil); u.uBas.value.copy(a.bas); u.uSol.value.copy(a.soleil); u.uS.value.set(a.sx, a.sy * .62, -.75); u.uE.value = a.etoiles; u.uA.value = a.aurore;
    this.chaine.position.y = -4 - alt * .098; this.nuages.position.y = -50 + Math.max(0, 28 * doux(60, 330, alt)) - Math.max(0, alt - 330) * .05; this.nuages.position.x = Math.sin(horloge.value * .01) * 8;
  }
}

/* ---------- la Brume : elle monte et elle gèle ---------- */
export class Brume {
  constructor(scene) {
    this.n = 96; this.g = new THREE.Group(); scene.add(this.g);
    const geo = new THREE.IcosahedronGeometry(1, 2); this.u = { uC: { value: C('#fff') }, uT: horloge };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: true,
      vertexShader: `varying vec3 vN; varying vec3 vP; varying float vK; uniform float uT; void main(){ vec3 p=position; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); float k=sin(w.x*1.3+uT*1.7)*.10+sin(w.y*1.9-uT*1.2+w.z)*.10; w.xyz+=normalize((instanceMatrix*vec4(p,0.)).xyz)*k; vK=w.y; vP=w.xyz; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vP; varying float vK; uniform vec3 uC; uniform float uT;
        void main(){ float l=vN.y*.5+.5; vec3 o=vec3(.16,.30,.72); vec3 c=mix(mix(o,uC,.35),mix(uC,vec3(1.),.55),smoothstep(.18,.95,l+vN.x*.12)); float f=pow(1.-abs(vN.z),2.); c+=vec3(.35,.62,1.)*f*.35; gl_FragColor=vec4(c,.97);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.m = new THREE.InstancedMesh(geo, m, this.n); this.m.frustumCulled = false; this.m.renderOrder = 4; this.g.add(this.m);
    this.voile = new THREE.Mesh(new THREE.PlaneGeometry(90, 46), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; varying vec3 w; void main(){v=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v; varying vec3 w; uniform vec3 uC; uniform float uT;${BRUIT_GLSL} void main(){ float n=fb(w.xy*.22+vec2(uT*.10,-uT*.16)); float a=smoothstep(1.,.80,v.y+n*.10-.03); vec3 c=mix(vec3(.13,.24,.62),uC,.30+n*.55*smoothstep(.5,1.,v.y)); gl_FragColor=vec4(c,a*.93);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.voile.position.z = 2.2; this.voile.renderOrder = 5; this.g.add(this.voile);
    // des yeux s'allument parfois dedans
    this.yeux = []; for (let i = 0; i < 5; i++) { const y = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#d9fbff', fog: false, depthTest: false, transparent: true })); e.position.x = s * .24; e.scale.set(1, 1.35, .4); y.add(e); } y.renderOrder = 8; y.children.forEach(e => e.renderOrder = 8); this.yeux.push(y); this.g.add(y); }
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion();
  }
  maj(y, cx, a) {
    this.u.uC.value.copy(a.brume); this.g.position.y = y; const t = horloge.value, v = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) {
      const L = 34, x0 = hacher(i, 1, 3) * L + t * (.25 + hacher(i, 2, 3) * .5) * (i & 1 ? 1 : -1), x = ((x0 - cx + L * 50) % L) - L / 2 + cx, r = 1.1 + hacher(i, 3, 3) * 1.5, z = -2.2 + (i / this.n) * 5.6;
      v.set(x, -r * .55 - hacher(i, 4, 3) * 1.3 - (i % 3) * .9 + Math.sin(t * .9 + i * 1.7) * .28, z); s.set(r * 1.35, r * (.95 + .08 * Math.sin(t * 1.3 + i)), r); this.M.compose(v, this.Q, s); this.m.setMatrixAt(i, this.M);
    } this.m.instanceMatrix.needsUpdate = true; this.voile.position.set(cx, -24.2, 3.6);
    this.yeux.forEach((e, i) => { const c = Math.floor(t / 5 + i * .37), u = (t / 5 + i * .37) - c, x = (hacher(c, i, 77) - .5) * 9 + cx; e.position.set(x, -3.2 - hacher(c, i, 78) * 4, 4.2); const o = doux(.1, .2, u) * (1 - doux(.62, .7, u)), cl = (u * 5 % 1.7) > 1.55 ? .1 : 1; e.scale.setScalar(.9 + hacher(c, i, 79) * .7); e.scale.y *= cl; e.children.forEach(k => k.material.opacity = o * .95); });
  }
}
