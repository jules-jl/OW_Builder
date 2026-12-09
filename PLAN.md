# OW Stadium Builder — Plan

## Objectif

Une app web légère, dockerisée, qui propose le build Stadium idéal :

- **Entrées** : mon héros, les 5 héros adverses, leurs pouvoirs si je les connais (optionnel), mes alliés (optionnel), le mode : **Partie rapide (5 manches max, premier à 3)** ou **Compétitif (7 manches max, premier à 4)**.
- **Sortie** : un plan **manche par manche** (quel pouvoir prendre, quoi acheter, quoi revendre), avec pour chaque choix une courte explication (« anti-soin car Moira + Juno en face »).
- **En cours de partie** : on modifie la compo adverse ou l'état actuel, et la suite du plan est recalculée.

## Principes

1. **Pas de backend.** Les données sont préparées à l'avance par des scripts et stockées en JSON. L'app est un site statique servi par nginx.
2. **Uniquement des sources ouvertes** (vérifiées le 2026-12-08) :
   | Source | Contenu | Usage |
   |---|---|---|
   | Wiki Fandom (API MediaWiki) — `Stadium/Items`, `<Héros>/Stadium` | Pouvoirs, objets, rareté, **prix**, bonus chiffrés, historique des patchs | Source principale |
   | Patchnotes officielles Blizzard | Derniers changements | Détecter le retard du wiki |
   | Mes parties enregistrées | Victoire/défaite + build + compo | Winrate personnel |
   - stadiumbuilds.io **n'est pas utilisé** : son API est privée (Supabase).
   - Le wiki est sous licence CC-BY-SA : il faut le créditer dans l'app.
3. **La rentabilité des objets est calculée par nous**, à partir des bonus chiffrés, de leur prix et du profil du héros.
4. **Moteur = logique pure en TypeScript, testée.** L'interface ne fait qu'afficher.

## Stack

- **Front** : Vite + TypeScript + Preact (bundle de quelques dizaines de ko).
- **Scripts de données** : TypeScript lancé avec Node (`npm run data:update`), même langage que le front.
- **Validation des données** : zod (un JSON mal formé fait échouer le script).
- **Tests** : vitest.
- **Docker** : build multi-stage `node:22-alpine`, puis `nginx:alpine` (image d'environ 70 Mo, dont ~50 Mo pour nginx:alpine lui-même). `docker compose up` suffit pour lancer l'app.

## Arborescence prévue

```
data/
  raw/            # cache brut du wiki et des patchnotes (non édité à la main)
  overrides/      # corrections manuelles quand le wiki est en retard
  tags/           # tags des objets et des héros adverses (écrits à la main)
  profiles/       # profil de chaque héros joué : poids des stats (écrit à la main)
  rules.json      # règles Stadium : crédits de départ, gain par manche, emplacements, manches à pouvoir…
public/data/      # JSON final consommé par l'app (généré)
scripts/          # extraction wiki, patchnotes, normalisation, rapport de fraîcheur
src/engine/       # moteur de recommandation (pur, testé)
src/ui/           # interface Preact
Dockerfile, docker-compose.yml
```

## Le moteur, en bref

1. **Valeur d'un objet pour mon héros** = somme(bonus × poids de la stat dans le profil du héros) + bonus contextuels liés aux tags.
   *Ex. : pour Junkrat, la puissance de capacité a un poids élevé et la vitesse d'attaque un poids faible.*
2. **Contexte adverse** : chaque héros adverse a des tags (soin, armure, bouclier, barrière, volant, dive, burst, contrôle…). On les cumule, et ils augmentent la valeur des objets correspondants (anti-soin, pénétration d'armure, survie…).
   **Alliés** : si un allié couvre déjà un besoin (anti-soin…), la valeur de l'objet correspondant baisse.
3. **Rentabilité** = valeur / prix.
4. **Styles de jeu** : chaque héros a plusieurs styles (Junkrat : Grenadier, Mines, Piégeur), tirés des builds d'exemple de Blizzard. Un style change les poids des stats, privilégie certains pouvoirs et a des matchups (« Piégeur : bon contre le dive, faible contre les héros volants »). Le moteur planifie chaque style et garde le meilleur contre l'équipe adverse, en expliquant pourquoi.
   **Pouvoirs adverses** (optionnel) : chaque pouvoir a des tags (« +vol », « +soin »…) qui s'ajoutent à ceux du héros adverse quand on les renseigne.
5. **Pouvoirs** : on choisit le meilleur pouvoir à chaque manche à pouvoir (définies dans `rules.json`), en tenant compte des synergies avec les objets.
6. **Plan d'achat** : une recherche sur les manches (beam search) sous contraintes : budget de chaque manche, nombre d'emplacements, revente.
   - Le nombre de manches est un **maximum** : une partie rapide peut finir en 3 manches, une compétitive en 4. Chaque manche est donc pondérée par sa **probabilité d'être jouée** (le calcul part de 50/50 par manche et pourra être affiné avec mes parties). Un objet acheté tard « rapporte » moins s'il y a de fortes chances que la partie soit déjà finie.
   - Manches à pouvoir (wiki, vérifié le 2026-12-08) : 1, 2, 3, 5 en partie rapide ; 1, 2, 4, 6 en compétitif, soit 4 pouvoirs dans les deux modes. Le dernier pouvoir compte moins, car sa manche n'est pas toujours jouée.
   - La revente se fait au prix d'achat (wiki) : économiser ne rapporte donc rien, on achète le meilleur build possible à chaque manche et on revend plus tard. La recherche garde quand même des plans « avec économies » au cas où la revente serait inférieure au prix (`sellRefund` dans `rules.json`).
7. **Ajustement personnel** : le winrate de mes parties enregistrées corrige les scores, avec un lissage bayésien pour que 3 parties ne faussent pas tout.
8. **Explications** : chaque choix garde ses raisons principales pour les afficher.

## Étapes

Chaque étape se termine par quelque chose de vérifiable et un commit.

### Étape 0 — Mise en place
- `git init`, `.gitignore`, projet Vite + TS + Preact, vitest, une page « hello ».
- Dockerfile et docker-compose qui servent cette page.
- **Vérif** : `docker compose up`, puis la page s'affiche sur http://localhost:8080.

### Étape 1 — Extraction des données du wiki
- Script qui liste toutes les pages `*/Stadium` et `Stadium/Items` par l'API, avec un cache dans `data/raw/` et un délai entre les requêtes pour ne pas surcharger le wiki.
- Parseur du template `{{Ability details}}` : nom, héros, type, catégorie, rareté, prix, bonus, description, images.
- Filtrage des pouvoirs et objets marqués « Removed ».
- Normalisation et validation (zod), puis génération de `public/data/items.json`, `powers.json`, `heroes.json`.
- **Vérif** : tests du parseur sur des extraits réels ; on compare **à la main avec le jeu** les prix et les stats de Junkrat et Soldat: 76.

### Étape 2 — Fraîcheur et patchs
- Script qui lit les patchnotes officielles, isole les sections Stadium et les compare à la date du dernier patch noté sur le wiki pour chaque héros.
- Il génère `data/reports/stale.md`, la liste de ce qui est peut-être obsolète.
- Les `data/overrides/*.json` corrigent les valeurs, et le build les applique par-dessus le wiki.
- Chaque fichier de données porte la version du patch.

### Étape 3 — Règles, tags, profils (travail manuel, en partie avec toi)
- `rules.json` : crédits de départ, gain par manche (victoire/défaite), nombre d'emplacements, revente, manches à pouvoir. **À vérifier en jeu.**
- Tags des objets : une première version proposée automatiquement à partir des bonus et des descriptions, puis relue.
- Tags des 5 héros adverses les plus courants, puis de tous.
- Profils de Junkrat et Soldat: 76 (poids des stats).

### Étape 4 — Moteur
- Valeur, rentabilité, choix des pouvoirs, plan d'achat manche par manche, explications.
- Tests avec des scénarios concrets : « Junkrat contre Cass/D.Va/Torb/Juno/Moira en 7 manches doit contenir un anti-soin », « en 5 manches, aucun objet à plus de X crédits avant la manche 3 », etc.

### Étape 5 — Interface
- Choix du héros, 5 emplacements adverses (avec recherche), leurs pouvoirs (optionnel), alliés optionnels, réglage 5/7 manches.
- Affichage du style retenu et de la comparaison des styles, avec leurs matchups.
- Résultat : un onglet par manche, avec les pouvoirs et les objets (icônes, prix, explications).
- Sélection : grille de portraits par rôle (recherche incluse) pour les héros, et pouvoirs adverses en icônes (4 emplacements par adversaire).
- Mode « en cours de partie » : indiquer la manche actuelle, les crédits et les objets possédés, puis recalculer.
- Partage : l'état complet est encodé dans l'URL.

### Étape 6 — Suivi de mes parties
- **Fait.** Après une partie : victoire/défaite, style, build, pouvoirs et compos, stockés dans le `localStorage` (`src/history/` pour la logique, `src/ui/components/Journal.tsx`), avec export/import JSON.
- Ces données alimentent le moteur (point 7) : le winrate de chaque style du héros, lissé comme si 10 parties à 50 % précédaient, multiplie le score du style (de 0,9 à 1,1, `TUNING.personal`).

### Étape 7 — Généralisation
- **Fait.** `npm run profiles:generate` écrit un profil par héros dans `data/profiles/` (`reviewed: false`) : poids des stats selon le rôle et selon les capacités que le wiki associe à chaque stat, parts de capacités, et un style par build d'exemple de Blizzard (poids arme/capacité selon les objets achetés). Jetpack Cat et Ramattra, sans build d'exemple sur le wiki, ont 3 styles écrits à la main (`data/custom-styles.json`). Les matchups des 90 styles générés sont dans `data/style-matchups.json` (estimations avec une raison par style, qui survivent à la régénération) ; seul Junkrat a des matchups tirés de sources chiffrées. Un profil sans `reviewed: false` n'est jamais réécrit (Junkrat, Soldat: 76). L'interface prévient quand le profil est généré.
- **Fait.** Tags des pouvoirs : les 162 suggestions non vides ont été relues (21 corrigées, surtout des `antiAir` ou `flying` à tort), soit 234 relus sur 395. Les 161 sans tag restent « suggérés » (vides).
- **Reste à faire, avec des données :** ajuster les poids. Il faut d'abord des parties enregistrées (étape 6) ; l'ajustement par style est déjà branché, l'ajustement des poids eux-mêmes se fera à la main d'après le bilan.
- **Reste à faire :** confronter les matchups de styles à tes parties, `heroTags` à relire pour les héros adverses, et ajuster les profils générés un par un (`reviewed: true`).

## Points ouverts

- Les valeurs de `rules.json` sont à confirmer en jeu.
- Icônes : le CDN d'images de Fandom refuse les requêtes venant d'autres sites (Cloudflare). `npm run data:update` télécharge donc les icônes (vignettes 72 px) depuis le wiki Overwatch de weirdgloop.org, qui sert le même contenu CC BY-SA, dans `public/icons/`. Les portraits des héros (`Icon-<Héros>.png`) viennent du même wiki (`heroIconFile`, avec deux noms de fichier particuliers : Kiriko, Soldier: 76). Il manque 5 icônes de Mercy, que le wiki n'a pas : l'interface y met un badge (rareté + catégorie).
- Composition d'équipe : compétitif 1 tank, 2 dégâts, 2 soutiens (wiki, Role Queue) ; partie rapide « Open Queue » avec au plus 1 tank (obligatoire), 2 dégâts et 3 soutiens (patchnotes 2026-10-06). Les limites sont dans `rules.json` (`roleLimits`) et les sélecteurs d'adversaires et d'alliés désactivent un rôle complet.
- Matchups héros contre héros : `data/matchups.json` (ratings Counterwatch recopiés d'une compilation faite à la main, 2026-12-09). `npm run data:update` les rend symétriques dans `public/data/matchups.json` ; les paires contredites par l'autre page comptent pour moitié (`unreliable`). Le moteur en tire une « pression » : la somme des ratings des adversaires multiplie le poids des stats de survie (×0,85 à ×1,3), et l'interface liste les duels.
