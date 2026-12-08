# Données Stadium peut-être obsolètes

Généré le 2026-12-08 par `npm run data:update`. Ne pas éditer : les corrections vont dans `data/overrides/`.

Dernier patch officiel lu : 2026-12-08 (Overwatch Retail Patch Notes – December 8, 2026).

## Résumé

- Héros en retard sur les patchnotes : 15 / 32
- Changements d'objets généraux non repris : 4
- Changements de règles Stadium : 1
- Héros absents du wiki : Ramattra
- Overrides probablement inutiles : 0
- Valeurs à vérifier en jeu : 4

| Héros | Dernière date wiki | En retard depuis | Changements |
|---|---|---|---|
| Ana | 2026-06-25 | 2026-08-11 | 3 |
| Ashe | 2026-06-16 | 2026-08-11 | 1 |
| Cassidy | 2026-07-14 | 2026-11-03 | 2 |
| D.Va | 2026-06-16 | 2026-08-11 | 10 |
| Freja | 2026-06-25 | 2026-12-08 | 2 |
| Genji | 2026-06-25 | 2026-09-08 | 2 |
| Jetpack Cat | 2026-06-16 | 2026-08-11 | 3 |
| Junker Queen | 2026-07-14 | 2026-09-08 | 1 |
| Kiriko | 2026-07-14 | 2026-08-11 | 3 |
| Orisa | 2026-06-25 | 2026-08-11 | 2 |
| Sojourn | 2026-06-25 | 2026-11-03 | 3 |
| Tracer | 2026-06-16 | 2026-08-11 | 1 |
| Vendetta | 2026-06-25 | 2026-09-08 | 3 |
| Winston | 2026-06-16 | 2026-11-03 | 3 |
| Wuyang | 2026-07-14 | 2026-08-11 | 2 |

## À vérifier en jeu

- item `d-va-matrix-empowerment` : prix absent des patchnotes, 10000 estimé
- item `d-va-robo-bowling` : prix absent des patchnotes, 10000 estimé
- item `d-va-d-mon-s-detonator` : stats et prix repris de Dae-Hyun's Detonator, la patchnote du rework ne les donne pas
- item `d-va-meka-exo-suit` : stats et prix repris de Busan Blaster (50 Armor, 9000), la patchnote du rework ne les donne pas

## Règles Stadium (à reporter dans rules.json)

- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) General Changes — général
    - Quick Play is now Open Queue but with role limits of 1 Tank, 2 Damage, and 3 Supports. 1 Tank is required.
    - Passive Health from Currency has been reduced by 50%.

## Objets généraux

- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **El-Saka Suppressor** (Epic Weapon General Item) `el-sa-ka-suppressor` — modifié
    - Healing reduction now applies on all Weapon Damage.
    - Healing reduction increased to 40% (Up from 35%).
    - Healing reduction duration reduced to 2s (Down from 3s).
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Cybervenom** (Epic Ability General Item) `cybervenom` — modifié
    - Healing reduction increased to 40% (Up from 35%).
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Ultimate E.M.P** (Epic Ability General Item) `ultimate-e-m-p` — ✔ override
    - New
    - 25 Health
    - 5% Attack Speed
    - 5% Cooldown Reduction
    - After spending your Ultimate Charge, for 3s your damage applies 100% Healing Reduction for 5s.
    - 9000 Cost
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Biolight Overflow** (Rare Survival General Item) `biolight-overflow` — ✔ override
    - Removed.
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Divine Intervention** (Epic Survival General Item) `divine-intervention` — ✔ override
    - Shields increased to 75 (Up from 50).
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Nebula Conduit** (Epic Survival General Item) `nebula-conduit` — ✔ override
    - Health increased to 75 (Up from 50).
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Sundering Vial** (Epic Survival General Item) `sundering-vial` — modifié
    - Overhealth reduction increased to 40% (Up from 35%).
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) **Siphon Snippet** (Gadget) `siphon-snippet` — modifié
    - Healing reduction increased to 40% (Up from 35%).

## Ana (wiki : 2026-06-25)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Artsy Dartsy** (Power) `ana-artsy-dartsy` — modifié
    - Added "Landing a scoped [Sleep Dart] reduces its cooldown by 5s".
    - 75 base damage now only applies to scoped [Sleep Dart].
    - Increased base damage now works with Comfy Cloud.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Dream Field** (Power) `ana-dream-field` — modifié
    - Max Life heal increased to 20% (Up from 15%).
- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) **Falconer** (Power) `ana-falconer` — modifié
    - Attack speed bonus increased to 50% (Up from 30%).
    - Ultimate Charge gain reduced to 10% (Down from 25%).

## Ashe (wiki : 2026-06-16)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **B.O.B Jr.** (Power) `ashe-b-o-b-jr` — modifié
    - Ultimate Cost reduction increased to 60% (Up from 50%).

## Cassidy (wiki : 2026-07-14)

- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Barrage Blastin'** (Power) `cassidy-barrage-blastin` — modifié
    - Damage increased to 50% reduced damage (Up from 60% reduced).
- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Silver Bullet** (Power) `cassidy-silver-bullet` — modifié
    - Damage increased to 60 (Up from 50).

## D.Va (wiki : 2026-06-16)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Facetanking** (Power) `d-va-facetanking` — modifié
    - Reworked from "[Defense Matrix] heals you for 30% of the damage it blocks" to "When you mitigate 150 damage with [Defense Matrix], heal yourself for 15% of that damage and all other allies within 6m for 25% of that damage".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Focused Fusion** (Power) `d-va-focused-fusion` — modifié
    - Added "when dealing Weapon damage to enemies beyond 8m, [Defense Matrix] recovers 33% faster".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Ignition Burst** (Power) `d-va-ignition-burst` — modifié
    - Damage reduced to 40 (Down from 60).
    - Duration reduced to 2s (Down from 3s).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **MEKA Evac Shield** (Power) — **nouveau**
    - New
    - "+50% [Call Mech] Radius. When ejecting or re-entering your [Mech], grant Overhealth equal to 20% of Max Life for 5s".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **MEKA Ejector** (Power) — **nouveau**
    - Reworked from Express Detonation.
    - Changed from "+50% [Call Mech] Radius. [Self-Destruct] explodes 15% faster" to "[Self-Destruct] explodes 25% faster and costs 50% less Ultimate Charge but deals 75% reduced damage and only grants 75% Ultimate Charge after detonation".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Stat Boost** (Power) `d-va-stat-boost` — modifié
    - Changed from "During the first 2s of [Boosters], [Defense Matrix] recovers 125% faster" to "[Boosters] damage grants 0.5s [Booster] Duration and restores 5% [Defense Matrix] Resource and heals 5% Max Life".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Tokki Slam** (Power) `d-va-tokki-slam` — modifié
    - Now scales from Max Life instead of Max Shields and Armor.
    - Scaling reduced to 15% (Down from 25%).
    - Now counts as [Boosters] damage.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Nano Cola™ Nitrous** (Rare Weapon Hero Item) `d-va-nano-cola-nitrous` — ✔ override
    - 25 Health.
    - 5% Weapon Power.
    - "While ejected from your [Mech], gain 20% Move Speed, 10% Attack Speed, and 50% Max Ammo".
    - 5000 Cost.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Matrix Empowerment** (Epic Weapon Hero Item) `d-va-matrix-empowerment` — ✔ override
    - New
    - 10% Attack Speed
    - "When you mitigate 150 damage with [Defense Matrix], deal 20% increased Weapon Damage for 3s".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Vesuvius Protocol** (Rare Ability Hero Item) `d-va-vesuvius-protocol` — ✔ override
    - Removed.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **D.Mon's Detonator** (Epic Ability Hero Item) `d-va-d-mon-s-detonator` — ✔ override
    - Reworked from Dae-Hyun's Detonator.
    - Changed from "If your [Mech] detonates while mid-air, increase [Self-Destruct] explosion damage and range by 100%" to "During [Self-Destruct], if your [Mech] detonates while mid-air or deals [Boosters] damage, [Self-Destruct] explodes 100% larger and causes enemies to take 50% more damage for 5s".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Robo-Bowling** (Epic Ability Hero Item) `d-va-robo-bowling` — ✔ override
    - New
    - 25 Armor.
    - 15% Ability Power.
    - During [Self-Destruct], [Boosters] move 50% faster, deal 300% bonus damage, and knock up enemies.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Solo Spec** (Rare Survival Hero Item) `d-va-solo-spec` — ✔ override
    - Removed.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **MEKA Exo Suit** (Epic Survival Hero Item) `d-va-meka-exo-suit` — ✔ override
    - Reworked from Busan Blaster.
    - Changed from "Ability: Use [Secondary Fire] while de-meched to fire an explosive piercing shot that deals 80 damage" to "While ejected from your [Mech], hold [Jump] to fly and hold [Secondary Fire] to fire an explosive shot that deals up to 80 damage and slows enemies by 30% for 3s".
- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) **MEKA Ejector** (Power) — introuvable
    - Ultimate Charge cost reduction increased to 60% (Up from 50%).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Ignition Burst** (Power) `d-va-ignition-burst` — modifié
    - Burn damage reduced to 30 (Down from 40).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Facetanking** (Power) `d-va-facetanking` — modifié
    - Self healing scalar reduced to 10% (Down from 15%).

## Freja (wiki : 2026-06-25)

- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) Freja — général
    - Base Take Aim damage reduced to 70 (Down from 75).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Lille Fælde** (Power) `freja-lille-f-lde` — modifié
    - Effectiveness reduced to 50% reduced (Down from 40% reduced).

## Genji (wiki : 2026-06-25)

- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) **Laceration** (Power) `genji-laceration` — modifié
    - Cooldown reduction per target increased to 2.5s (Up from 2s).
- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Wyrm's Maw** (Power) `genji-wyrm-s-maw` — modifié
    - Swift Strike Damage per stack increased to 15% (Up from 10%).

## Jetpack Cat (wiki : 2026-06-16)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Purr-sistence** (Power) `jetpack-cat-purr-sistence` — modifié
    - Increased duration for each Purr target reduced to 10% (Down from 15%).
    - Max increased duration reduced to 50% (Down from 75%).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Tow-Beans** (Power) `jetpack-cat-tow-beans` — modifié
    - Now triggers off of any damage instead of just Ability damage.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Recycling Rounds** (Epic Weapon Hero Item) `jetpack-cat-recycling-rounds` — ✔ override
    - Added 20% [Purr] Cooldown Reduction.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Purr-imeter Expander** (Epic Ability Hero Item) `jetpack-cat-purr-imeter-expander` — ✔ override
    - Cost increased to 11000 (Up from 10000).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Fuel Pod** (Rare Survival Hero Item) `jetpack-cat-fuel-pod` — ✔ override
    - Cost reduced to 5000 (Down from 10000).
- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) **Territorial** (Power) `jetpack-cat-territorial` — modifié
    - Damage reduced to 20% of healing (Down from 30%).

## Junker Queen (wiki : 2026-07-14)

- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) **Cut 'Em Gracie** (Power) `junker-queen-cut-em-gracie` — modifié
    - Return damage reduced to 30 (Down from 40).

## Kiriko (wiki : 2026-07-14)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Fleet Foot** (Power) `kiriko-fleet-foot` — modifié
    - Added "cooldown is reduced by 20% when used without a target".
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Foxy Fireworks** (Power) `kiriko-foxy-fireworks` — modifié
    - Empowered shots increased to 5 (Up from 3).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Keen Kunai** (Power) `kiriko-keen-kunai` — modifié
    - Cooldown refund increased to 25% (Up from 20%).

## Orisa (wiki : 2026-06-25)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Critical Charger** (Power) `orisa-critical-charger` — modifié
    - Critical damage increased to 100% (Up from 75%).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **OR-15 Escalator** (Power) `orisa-or-15-escalator` — ✔ override
    - Reworked to Power.
    - Now increases Weapon Damage instead of granting Weapon Power.
    - Max Damage reduced to 30% (Down from 40%).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Core Cooling** (Epic Weapon Hero Item) `orisa-core-cooling` — ✔ override
    - Reworked to Item.
    - Added 15% Weapon Lifesteal.
    - Attack Speed during Fortify increased to 15% (Up from 10%).
    - Added 10000 Cost.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **3D-Printed Lance** (Epic Ability Hero Item) `orisa-3d-printed-lance` — modifié
    - Added "[Energy Javelin] critical hits reduce an additional 1.5s".

## Sojourn (wiki : 2026-06-25)

- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Hard Stuck** (Power) `sojourn-hard-stuck` — modifié
    - Damage increased to 10% reduced damage (Up from 25% reduced).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Aftershock** (Power) `sojourn-aftershock` — modifié
    - Damage increased to 60% Charged Shot damage (Up from 50%).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Drill Kick** (Power) `sojourn-drill-kick` — modifié
    - Damage increased to 85 (Up from 75).

## Tracer (wiki : 2026-06-16)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Impulsive** (Power) `tracer-impulsive` — modifié
    - Pulse Bomb Damage decreased to 70% reduced (Down from 60% reduced).

## Vendetta (wiki : 2026-06-25)

- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) **Apex Bloodlust** (Power) `vendetta-apex-bloodlust` — modifié
    - Lifesteal per stack reduced to 4% (Down from 5%).
- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Apex Bloodlust** (Power) `vendetta-apex-bloodlust` — modifié
    - Lifesteal reduced to 3% (Down from 4%).
- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Rampant Onslaught** (Power) `vendetta-rampant-onslaught` — modifié
    - Eliminations per increased stack of Onslaught increased to 3 (Up from 2).

## Winston (wiki : 2026-06-16)

- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) **Tesla Field** (Power) `winston-tesla-field` — modifié
    - Tesla Field damage reduced to 30 every 1s (Down from 40).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Surge Protector** (Power) `winston-surge-protector` — modifié
    - Healing reduced to 20 (Down from 30).
- [2026-12-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-08) **Lucheng Launchers** (Power) `winston-lucheng-launchers` — modifié
    - Damage increased to 100% (Up from 75%).

## Wuyang (wiki : 2026-07-14)

- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Bifurcation** (Power) `wuyang-bifurcation` — modifié
    - Duration increased to 5s (Up from 4s).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Paindrops** (Power) `wuyang-paindrops` — modifié
    - Empowered shots increased to 3 (Up from 2).
    - Damage per extra Orb increased to 30% (Up from 20%).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Aquajet Amplifier** (Epic Weapon Hero Item) `wuyang-aquajet-amplifier` — ✔ override
    - Cost reduced to 10000 (Down from 12000).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Tidekeeper's Connector** (Epic Weapon Hero Item) `wuyang-tidekeeper-s-connector` — ✔ override
    - Cost increased to 11000 (Up from 10000).
    - Added 10% Ability Power.
    - Cooldown reduction every 1s increased to 0.5s (Up from 0.3s).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Wave Lance** (Epic Weapon Hero Item) `wuyang-wave-lance` — ✔ override
    - Cost increased to 12000 (Up from 10000).
    - Weapon Power increased to 20% (Up from 10%).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Hydro Mender** (Rare Survival Hero Item) `wuyang-hydro-mender` — ✔ override
    - Removed.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Oceanic Ointment** (Rare Survival Hero Item) `wuyang-oceanic-ointment` — ✔ override
    - Cost reduced to 3750 (Down from 4000).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Hydration Break** (Epic Survival Hero Item) `wuyang-hydration-break` — ✔ override
    - New.
    - 50 Shields.
    - "When you use [Rushing Torrent], place Passive [Restorative Stream] on yourself with 25% reduced healing".
    - 9000 Cost.

## Ramattra (absent du wiki)

- [2026-06-16](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/#patch-2026-06-16) **Omnium Augment** (Rare Hero Weapon Item) — introuvable
    - Cost increased to 5000 (Up from 4500).
- [2026-06-16](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/#patch-2026-06-16) **Nano-Mender** (Epic Hero Survival Item) — introuvable
    - Cost reduced to 9000 (Down from 11000).
- [2026-06-16](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/#patch-2026-06-16) **Swirling Ward** (Epic Hero Ability Item) — introuvable
    - Increased Jump Height now only affects you and not your allies.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Vengeful Vortex** — introuvable
    - Detonation bonus damage reduced to 25 (Down from 50).
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) **Insatiable Spiral** — introuvable
    - Ravenous Vortex bonus damage reduced to 15% (Down from 30%).

## Corrections de bugs (pour info)

- [2026-06-18](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/#patch-2026-06-18) Bug Fixes - Stadium Updates — général
    - Fixed an issue where Aerial Distresser was procing Ashe's Calamity Power more than intended.
    - Fixed an issue where when using Tracer's Temportal Power, Interacting and Recalling at the same time would reset Recall's cooldown.
    - Fixed an issue where healing from Winston's Surge Protector Power would continue longer than intended if Pocket Projector is active.
    - Fixed an issue where Moira's Extendrils item prevented Ethereal Excision from granting bonus damage or healing.
    - Fixed an issue where Three Tap Tommygun's DOT counted as Critical Hits for Cassidy's Bullseye Power and Kiriko's Keen Kunai Power.
    - Fixed an issue where using Swift Strike right after Genji's Dragon Strike Item made players unable to use the rest of Dragon Blade.
    - Fixed an issue where Sojourn's Overclocked Surge stats were not functional.
- [2026-06-25](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/#patch-2026-06-25) Stadium — général
    - Fixed a bug where Reaper's Wall of Life and Death Power would not heal allies if they were not within range upon initial cast.
    - Fixed a bug where casting Dragonblade while Deflecting with Dragon's Breath and Iaido Strike Powers equipped would not properly trigger Dragon's Breath.
    - Fixed a bug with Ashe's Calamity Power that allowed players to acquire more ammo than intended.
    - Fixed a bug with Moira's Chain Grasp Power where Biotic Grasp would only chain to 1 additional target.
    - Fixed a bug where D.Va's Dae-Hyun Detonator Hero Item would not grant 15% starting Ultimate Charge.
    - Fixed a bug where Mei's Ice Sheet Hero Item was not granting the correct stats.
    - Fixed a bug where Ana's Cluster Core Item was not granting Ability Power.
    - Fixed a bug where Soldier: 76's Rapid Response Radius Item did not increase Biotic Field's duration.
    - Fixed a bug where Kiriko's Good Fortune Power did not work with Projectile Speed.
    - Fixed a bug where Biotic Bullseye's effect would trigger off Three Tap Tommygun's DOT.
    - Fixed a bug where Exo Springs still counted as a Gadget for certain items.
    - Fixed a bug where Wuyang's Waveshatter didn't affect Splash Strike's damage.
    - Fixed a bug where Genji's Dragon Strike would prevent Dragon Blade's Ultimate VO to play.
    - Fixed a bug where Genji's Cybernetic Speed Power granted less Attack Speed than intended.
    - Fixed a bug where Reinhardt's Iron Drift did not properly knock back enemies when cancelling Charge.
    - Fixed a bug where Wuyang's Current Confluence would heal allies for less than intended.
    - Fixed a bug where using Gadgets on D.Va would not trigger certain Item effects.
    - Fixed a bug where combining Necrotic Repellant and Repulsion Greaves would cause Repulsion Greave's knockback effect to also hinder.
    - Fixed a bug where Moira's Spectral Beam power would shorten Coalescence Duration if used in quick succession.
- [2026-06-30](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/#patch-2026-06-30) Stadium — général
    - In a previous update, an issue where Ramattra’s Void Barrier could be cast more often than intended when the “Ramparts” power was equipped.
- [2026-07-14](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/07/#patch-2026-07-14) Stadium — général
    - Fixed an issue where Junker Queen's Bloodhound Mask wasn't properly granting bonus Weapon Power from Wounds.
    - Fixed an issue where Doomfist's Friendly Fissure caused Meteor Strike to deal full damage regardless of distance.
    - Fixed an issue where Cassidy's Gunslinger Grit was triggering before the reload had completed.
    - Fixed an issue where critically healing an ally after dealing Ability Damage with Cybervenom would apply Healing Reduction to allies.
    - Fixed an issue where Lucio's Hip Hop wasn't properly working with Wall Jump on Release option toggled off.
    - Fixed an issue where Mei's Frosting wasn't properly granting Ultimate Charge.
    - Fixed an issue where Ramattra's Barrier wasn't scaling with Ability Power.
    - Fixed an issue where Mei's Slowball would visually appear as though it was always the empowered projectile if the Power was sold while buff was active.
    - Fixed an issue where Kiriko's Leaf on the Wind would target sometimes target enemies.
    - In a previous update, fixed an issue where Moira's Spectral Beam had an incorrect effectiveness value.
- [2026-07-28](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/07/#patch-2026-07-28) Stadium — général
    - Fixed a bug with Three Tap Tommy Gun on D.Va.
- [2026-08-11](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/08/#patch-2026-08-11) Stadium — général
    - In a previous update, fixed an issue where Vortex Vial didn't grant the proper amount of Health.
    - In a previous update, fixed an issue where Three Tap Tommygun didn't work properly on D.Va.
    - In a previous update, fixed an issue where Friendly Fissure with Asteroid Smash wouldn't have any falloff damage.
    - In a previous update, fixed an issue where Lucio's Nano Boop item combined with Reverb was dealing more damage than intended.
    - Fixed an issue where D.Va could reset her boosters cooldown by destroying barriers and deployable when using MEKA Punch.
    - Fixed an issue where Junkrat's Bango Power would override the burn from Lithium Alloy.
    - Fixed an issue where Junkrat's Refreshing Radiation item removed the cooldown reduction from Successful Heist.
    - Fixed an issue where Skyline Nanite wasn't working properly with DOTs.
- [2026-09-08](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-08) Stadium — général
    - Fixed an issue where Mercy's Sympathetic Recovery passive wasn't properly working in Stadium.
    - Fixed an issue where Cut 'Em Gracie would sometimes pull targets not stuck by the blade.
- [2026-09-17](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/09/#patch-2026-09-17) Stadium — général
    - Fixed a gameplay issue with Mercy in Stadium. She has been re-enabled in all Stadium queues.
- [2026-10-06](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/10/#patch-2026-10-06) Stadium — général
    - Fixed a bug where Stadium Combined Leaderboards did not show any placements.
    - Fixed a bug where Stadium Quick Play games did not grant the appropriate amount of match XP.
- [2026-11-03](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-03) Stadium — général
    - In a previous update, removed grouping restrictions for Stadium Ranked after they were unintentionally re-enabled.
    - Fixed an issue where Vendetta's Scaled Steel was granting more Palatine Fang Swing Range than intended.
    - El'Saka Suppressor should now work properly on D.Va.
- [2026-11-05](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/11/#patch-2026-11-05) Stadium — général
    - Fixed an issue where the Scoreboard and related screens would not display properly.
