# Cross du collège

Appli web du cross du Collège Gabriel Paita (chrono, scan des dossards QR, résultats, synchro multi-tablettes, primaire).
Hébergée sur Netlify : chaque mise à jour de la branche `main` est mise en ligne automatiquement.

- Sources : `src/` — construire avec `python3 tools/build.py` (génère `public/`).
- Fonction de synchro : `netlify/functions/sync.mjs`.
