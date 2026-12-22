// Serveur du jeu : sert les fichiers et relie les téléphones d'une même cordée.
// Rien n'est stocké : quand tout le monde part, le salon disparaît.
const DEPOT = 'https://raw.githubusercontent.com/HugaxDev/lache-pas/main/web';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', glb: 'model/gltf-binary', mp3: 'audio/mpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
const MAX = 4;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); const m = url.pathname.match(/^\/salon\/([A-Z]{4})$/);
    if (m) { if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 }); return env.SALONS.get(env.SALONS.idFromName(m[1])).fetch(req); }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Méthode refusée', { status: 405 });
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html'; if (p.includes('..') || !/^\/[\w\-./]+$/.test(p)) return new Response('Introuvable', { status: 404 });
    if (env.ASSETS) return env.ASSETS.fetch(req);
    const ext = p.split('.').pop(), lourd = /^(glb|mp3|jpg|png|webp|woff2)$/.test(ext), r = await fetch(DEPOT + p, { cf: { cacheEverything: true, cacheTtl: lourd ? 3600 : 60 } });
    if (!r.ok) return new Response('Introuvable', { status: r.status === 404 ? 404 : 502 });
    return new Response(r.body, { headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': lourd ? 'public, max-age=86400' : 'public, max-age=60', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' } });
  },
};

export class Salon {
  constructor(ctx) { this.ctx = ctx; }
  async fetch(req) {
    const ici = this.ctx.getWebSockets(), voulu = new URL(req.url).searchParams.get('moi') || ''; const [client, serveur] = Object.values(new WebSocketPair());
    // retour après une coupure : l'ancienne connexion du même joueur est fermée
    const id = /^[a-z0-9]{12}$/.test(voulu) ? voulu : Array.from(crypto.getRandomValues(new Uint8Array(12)), v => (v % 36).toString(36)).join('');
    let n = 0; for (const w of ici) { const a = w.deserializeAttachment(); if (a?.id === id) { w.serializeAttachment(null); try { w.close(4000, 'remplacé'); } catch { } } else if (a) n++; }
    this.ctx.acceptWebSocket(serveur); if (n >= MAX) { serveur.send('{"t":"plein"}'); serveur.close(4001, 'plein'); return new Response(null, { status: 101, webSocket: client }); }
    serveur.serializeAttachment({ id, p: null }); serveur.send(JSON.stringify({ t: 'moi', id })); for (const w of ici) { const a = w.deserializeAttachment(); if (a?.p && a.id !== id) serveur.send(JSON.stringify({ t: 'p', id: a.id, p: a.p })); }
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 6000) return; const a = ws.deserializeAttachment(); if (!a) return; let j; try { j = JSON.parse(msg); } catch { return; } if (j?.t !== 'p' || typeof j.p !== 'object' || !j.p) return;
    const sortie = JSON.stringify({ t: 'p', id: a.id, p: j.p }); for (const w of this.ctx.getWebSockets()) if (w !== ws && w.deserializeAttachment()) { try { w.send(sortie); } catch { } }
    // fiche gardée avec la connexion, pour ceux qui arrivent après
    const { S, e, ...fiche } = j.p, cle = JSON.stringify([fiche.n, fiche.c, fiche.r, fiche.h && [fiche.h.ep, fiche.h.run, fiche.h.phase, fiche.h.ordre]]); if (cle !== a.cle) { try { ws.serializeAttachment({ id: a.id, p: fiche, cle }); } catch { } }
  }
  webSocketClose(ws) { this.partir(ws); } webSocketError(ws) { this.partir(ws); }
  partir(ws) { const a = ws.deserializeAttachment(); if (!a) return; ws.serializeAttachment(null); for (const w of this.ctx.getWebSockets()) if (w !== ws && w.deserializeAttachment()) { try { w.send(JSON.stringify({ t: 'x', id: a.id })); } catch { } } }
}
