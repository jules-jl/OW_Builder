# OW Stadium Builder

Recommandeur de builds pour le mode Stadium d'Overwatch. Le plan complet et l'ordre des étapes sont dans [PLAN.md](PLAN.md) : le lire avant de commencer une étape.

## Règles
- Pas de backend : site statique (Vite + TS + Preact) servi par nginx dans Docker.
- Données : wiki Fandom (API MediaWiki) + patchnotes Blizzard uniquement. Ne pas utiliser l'API de stadiumbuilds.io (privée).
- Ne jamais éditer `public/data/` à la main : c'est généré par `npm run data:update`. Les corrections vont dans `data/overrides/`.
- Le moteur (`src/engine/`) est du TypeScript pur, sans DOM, et chaque règle est couverte par un test vitest.
- Les scripts qui interrogent le wiki mettent les réponses en cache dans `data/raw/` et attendent entre deux requêtes.
- Une étape du plan = un commit. Lancer `npm test` avant de committer.
- Langue : code et identifiants en anglais, échanges avec l'utilisateur en français.
