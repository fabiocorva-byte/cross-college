# Cross du collège — consignes de travail

Appli web du cross (Collège Gabriel Païta) : chrono, scan des dossards QR, résultats, synchro multi-tablettes, onglet primaire.
En ligne : https://qrcrossfabio.netlify.app (projet Netlify `qrcrossfabio`, id c66e8f69-b839-4b6e-bb80-c648b3fa5f6f).

## Circuit de modification (demandé par Fabio)
1. Modifier les sources dans `src/` (jamais `public/index.html` à la main).
2. Construire : `python3 tools/build.py` (régénère `public/`).
3. Si `public/` change, incrémenter `CACHE` dans `src/sw.js` pour que les tablettes chargent la nouvelle version.
4. Tester (navigateur headless) avant d'envoyer.
5. Commit sur `main` puis `git push` : Netlify publie automatiquement (dépôt relié au projet).
6. Vérifier que le déploiement Netlify est « ready » en production.

## Structure
- `src/template.html` : interface (HTML/CSS/JS), placeholders remplacés au build.
- `src/core.js` : moteur (identifiants QR, courses, notes, classements, primaire).
- `src/pdfbibs.js` : PDF dossards / cartes de visite (sans bibliothèque).
- `src/qrgen.js` : générateur QR (Kazuhiko Arase, MIT).
- `src/defaults.json` : barème VMA, points, réglages par défaut (base élèves vide).
- `src/sw.js` : service worker (hors ligne).
- `netlify/functions/sync.mjs` : synchro entre tablettes (Netlify Blobs).
- `tools/make-icon.js` : régénère `src/icon.svg`.

## Règles
- Le dépôt est public : n'y mettre AUCUNE donnée élève (la base reste sur les appareils et dans Netlify Blobs).
- Réponses à Fabio en français, ton direct et concis.
