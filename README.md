# Lâche pas !

Jeu mobile 3D d'escalade en coopération, de 1 à 4 joueurs.

- `web/` : le jeu (HTML, modules JavaScript, three.js). Aucune étape de construction.
- `serveur/worker.js` : service Cloudflare `lache-pas`, sur jeu.hugax.fr. Il sert `web/` au commit indiqué par sa variable `VERSION`, garde les fichiers dans KV (`FICHIERS`) et relie les téléphones d'une même cordée (`SALONS`).
- `tools/` : forge des modèles 3D (Blender), sons, robots d'équilibrage et tests.

## Mettre à jour le site

1. Pousser sur `main`.
2. Mettre l'identifiant complet du commit dans la variable `VERSION` du service `lache-pas`.

## Essayer en local

`npx wrangler dev`, puis ouvrir l'adresse affichée. Tests : `tools/equilibre.mjs`, `tools/endurance.py`, `tools/essai_ligne.py`, `tools/essai_absence.py`.

Polices : Climate Crisis et Barlow (SIL OFL). Moteur 3D : three.js (MIT). QR code : qrcode-generator (MIT).
