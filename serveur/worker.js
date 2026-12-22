// Serveur du jeu : sert les fichiers et relie les téléphones d'une même cordée.
// Rien n'est stocké : quand tout le monde part, le salon disparaît.
const DEPOT = 'https://raw.githubusercontent.com/HugaxDev/lache-pas/';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', glb: 'model/gltf-binary', mp3: 'audio/mpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
const MAX = 4, introuvable = () => new Response('Introuvable', { status: 404 });

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url); const m = url.pathname.match(/^\/salon\/([A-Z]{4})$/);
    if (m) { if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 }); return env.SALONS.get(env.SALONS.idFromName(m[1])).fetch(req); }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Méthode refusée', { status: 405 });
    if (env.ASSETS) return env.ASSETS.fetch(req); // en local
    // Version en ligne : la variable VERSION contient l'identifiant complet du commit à servir.
    let sha = env.VERSION, p = decodeURIComponent(url.pathname); const v = p.match(/^\/v\/([0-9a-f]{40})(\/.*)$/);
    if (v) { sha = v[1]; p = v[2]; } if (p === '/') p = '/index.html'; if (!sha || p.includes('..') || !/^\/[\w\-./]+$/.test(p) || p.endsWith('/')) return introuvable();
    const cle = sha + p, garde = new Request('https://jeu.interne/' + cle); let r = await caches.default.match(garde);
    if (!r) {
      let corps = null; try { corps = await env.FICHIERS.get(cle, 'arrayBuffer'); } catch { }
      if (!corps) { const g = await fetch(DEPOT + sha + '/web' + p); if (g.status === 404) return introuvable(); if (!g.ok) return new Response('Réessaie dans un instant', { status: 503, headers: { 'Retry-After': '5' } }); corps = await g.arrayBuffer(); ctx.waitUntil(env.FICHIERS.put(cle, corps, { expirationTtl: 60 * 60 * 24 * 180 }).catch(() => { })); }
      r = new Response(corps, { headers: { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } }); ctx.waitUntil(caches.default.put(garde, r.clone()));
    }
    if (p !== '/index.html') return v ? r : new Response(r.body, { headers: { ...Object.fromEntries(r.headers), 'Cache-Control': 'public, max-age=3600' } });
    // la page pointe vers les fichiers de sa propre version : jamais de mélange après une mise à jour
    const html = (await r.text()).replace('<meta charset="utf-8">', `<meta charset="utf-8"><base href="/v/${sha}/">`); return new Response(html, { headers: { 'Content-Type': TYPES.html, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' } });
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
