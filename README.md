# Lâche pas !

Jeu mobile 3D d'escalade en coopération, de 1 à 4 joueurs.

- `web/` : le jeu (HTML, modules JavaScript, three.js). Aucune étape de construction.
- `serveur/worker.js` : service Cloudflare. Il sert `web/` depuis la branche `main` et relie les téléphones d'une même cordée.
- `tools/` : forge des modèles 3D (Blender), sons, robots d'équilibrage et tests.

Polices : Climate Crisis et Barlow (SIL OFL). Moteur 3D : three.js (MIT).
