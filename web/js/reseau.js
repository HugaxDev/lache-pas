// Salons en ligne. Même interface pour les deux transports :
//  - serveur du jeu (WebSocket) quand la page vient de son propre site ;
//  - salle Claude quand la page est ouverte comme artefact.
// Chaque téléphone publie son état complet ; rien n'est stocké.
const LETTRES = 'ABCDEFGHJKLMNPRSTUVWXYZ';
export const nouveauCode = () => Array.from({ length: 4 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join('');
export const codePropre = s => (s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
export const estClaude = () => !!(window.claude && window.claude.use);

class Base {
  constructor(code) { this.code = code; this.moi = null; this.pairs = new Map(); this.etat = {}; this.auChange = () => { }; this.auLien = () => { }; }
  recu(id, p) { let q = this.pairs.get(id); if (!q) this.pairs.set(id, q = { id, vu: 0, p: {} }); q.p = p || {}; q.vu = performance.now(); this.auChange(id, q.p); }
  perdu(id) { if (this.pairs.delete(id)) this.auChange(id, null); }
  autres() { return [...this.pairs.values()]; }
}
class SalonWS extends Base {
  async ouvrir() { this.vivant = true; await this.brancher(); return this; }
  brancher() {
    return new Promise((ok, ko) => {
      const w = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/salon/' + this.code + (this.moi ? '?moi=' + this.moi : '')); const d = setTimeout(() => ko(new Error('delai')), 9000);
      w.onmessage = m => { let j; try { j = JSON.parse(m.data); } catch { return; } if (j.t === 'moi') { clearTimeout(d); this.moi = j.id; this.essais = 0; this.auLien(true); if (Object.keys(this.etat).length) this.pousser(true); ok(); } else if (j.t === 'plein') { clearTimeout(d); this.vivant = false; ko(new Error('plein')); } else if (j.t === 'p' && j.id !== this.moi) this.recu(j.id, j.p); else if (j.t === 'x') this.perdu(j.id); };
      w.onclose = () => { clearTimeout(d); if (!this.vivant) return; this.auLien(false); this.essais = (this.essais || 0) + 1; if (this.essais > 12) return ko(new Error('ferme')); setTimeout(() => this.vivant && this.brancher().then(ok, () => { }), Math.min(4000, 300 * this.essais)); };
      w.onerror = () => { };
    });
  }
  publier(p) { Object.assign(this.etat, p); this.sale = true; }
  pousser(force) { if ((this.sale || force) && this.ws?.readyState === 1) { this.ws.send(JSON.stringify({ t: 'p', p: this.etat })); this.sale = false; return true; } }
  quitter() { this.vivant = false; try { this.ws.close(); } catch { } }
}
class SalonClaude extends Base {
  async ouvrir() {
    const lieu = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 9000))]); if (!lieu) throw new Error('compte');
    try { this.r = await lieu.join('lp-' + this.code.toLowerCase()); } catch (e) { throw new Error(e?.code === 'not_permitted' || e?.code === 'not_granted' ? 'compte' : 'ferme'); }
    await new Promise(ok => {
      const pret = setTimeout(ok, 4000); this.off = this.r.onPeers(c => {
        for (const q of c.peers) if (q.sameTab && !this.moi) { this.moi = q.peer; clearTimeout(pret); setTimeout(ok, 700); }
        for (const q of [...c.joined, ...c.updated]) if (!q.sameTab && q.kind === 'viewer') this.recu(q.peer, q.presence); for (const q of c.left) this.perdu(q.peer);
      }, () => { this.auLien(false); });
    }); if (!this.moi) this.moi = 'x' + Math.random().toString(36).slice(2, 10); this.off2 = this.r.onConnection(v => this.auLien(v)); return this;
  }
  publier(p) { Object.assign(this.etat, p); for (const k in p) (this.att ??= {})[k] = p[k]; }
  pousser() { if (this.att && this.r) { const a = this.att; this.att = null; this.r.presence(a).catch(() => { }); return true; } }
  quitter() { try { this.off?.(); this.off2?.(); this.r?.leave(); } catch { } }
}
export async function ouvrirSalon(code) { return (estClaude() ? new SalonClaude(code) : new SalonWS(code)).ouvrir(); }

const ETATS = ['libre', 'prise', 'pose'], a2 = v => Math.round(v * 100) / 100;
export const coder = a => [a2(a.x), a2(a.y), a2(a.vx), a2(a.vy), ETATS.indexOf(a.etat), a2(a.dx || 0), a2(a.dy || 0), a2(a.force), a2(a.gel), a.fige ? 1 : 0, a.sonne > 0 ? 1 : 0, a.chaud > 0 ? 1 : 0, a.glisse ? 1 : 0];
export function decoder(a, s, dt = 0) {
  const e = ETATS[s[4]], change = a.etat !== e, d = Math.hypot(a.x - s[0], a.y - s[1]); a.vx = s[2]; a.vy = s[3]; let x = s[0], y = s[1]; if (e === 'libre') { x += s[2] * dt; y += s[3] * dt - 11.5 * dt * dt; }
  a.errX = change || d > 4 ? 0 : a.x - x; a.errY = change || d > 4 ? 0 : a.y - y; if (d > 4 || change) { a.lisX = (d > 9 ? 0 : a.x - x); a.lisY = (d > 9 ? 0 : a.y - y); } a.x = x; a.y = y; if (!change) { a.lisX = (a.lisX || 0) + a.errX; a.lisY = (a.lisY || 0) + a.errY; }
  a.etat = e; a.dx = s[5]; a.dy = s[6]; a.force = s[7]; a.gel = s[8]; a.fige = !!s[9]; a.sonne = s[10] ? .5 : 0; a.chaud = s[11] ? 1 : 0; a.glisse = !!s[12];
}
