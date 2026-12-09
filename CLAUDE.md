# OW Stadium Builder

Recommandeur de builds pour le mode Stadium d'Overwatch. Le plan complet et l'ordre des étapes sont dans [PLAN.md](PLAN.md) : le lire avant de commencer une étape.

## Règles
- Pas de backend : site statique (Vite + TS + Preact) servi par nginx dans Docker.
- Données : wiki Fandom (API MediaWiki) + patchnotes Blizzard uniquement. Ne pas utiliser l'API de stadiumbuilds.io (privée).
- Ne jamais éditer `public/data/` ni `data/reports/` à la main : c'est généré par `npm run data:update`. Les corrections vont dans `data/overrides/` (chaque entrée a un `reason`, un `patch: YYYY-MM-DD` quand elle vient d'une patchnote officielle, et un `verify` pour toute valeur non sourcée ; `newItems`/`newPowers` ajoutent ce que le wiki n'a pas).
- Données écrites à la main : `data/rules.json` (chaque valeur a sa source dans `sources`, les valeurs non confirmées sont listées dans `verify`), `data/tags/`, `data/profiles/`, `data/custom-styles.json` (styles écrits à la main ; `build: {early, late, flex}` facultatif : les objets listés reçoivent un bonus au prix, les `late` seulement dans la seconde moitié de la partie, et ses pouvoirs comptent triple ; ce bonus est retiré quand on compare les styles), `data/style-matchups.json` (matchups des styles générés, avec une raison par style ; `burst` 0 à 1 facultatif : le style mise sur des dégâts rapides, les poids de dégâts montent et ceux de survie/lifesteal baissent), `data/matchups.json` (ratings héros contre héros avec leur source ; `unreliable` et `verify` listent les doutes) (`npm run profiles:generate` crée les profils manquants avec `reviewed: false` ; sans cette marque, ou à `true`, un profil n'est jamais réécrit). Les tags d'objets et de pouvoirs sont proposés par `npm run tags:suggest`, et une entrée `reviewed: true` n'est jamais réécrite. Les matchups des styles citent leurs sources (`sources`).
- Le moteur (`src/engine/`) est du TypeScript pur, sans DOM, et chaque règle est couverte par un test vitest.
- Les scripts qui interrogent le wiki mettent les réponses en cache dans `data/raw/` et attendent entre deux requêtes.
- Une étape du plan = un commit. Lancer `npm test` avant de committer.
- Langue : code et identifiants en anglais, échanges avec l'utilisateur en français.
