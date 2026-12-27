# Wasteland Bastion — consignes pour Claude

Jeu par navigateur de Gabriel : une colonie au cœur du Wasteland, à gérer et à défendre derrière un mur. Les combats sont en auto battler. Le jeu s'appelle aussi « Wasteland Defence ». L'historique complet des décisions est dans `docs/HISTORIQUE.md` : lis-le au début d'un nouveau chantier.

- Jeu en ligne : https://gabriel.desrochers.space/wasteland-bastion/ (gabounet211.github.io y redirige)
- Dépôt : github.com/gabounet211/wasteland-bastion, branche `main`
- Bible de l'univers (doc Claude) : https://claude.ai/artifact/5DQAoGp56bztgddjvBzBYv — l'onglet « Wasteland Defence » rassemble ce qui a été créé pour le jeu.

## Comment travailler avec Gabriel

- **Toujours en français.**
- **Étape par étape, avec des questions.** Avant un chantier, pose 2 à 4 questions numérotées sur les choix qui comptent (avec ta recommandation). Il répond souvent par numéro : « 1. oui 2. … ».
- **Propose des idées.** Gameplay, équilibrage, histoire, ennemis, lien avec l'univers : il aime qu'on lui en suggère. Signale les failles que tu remarques (exploit, stratégie dominante, difficulté qui s'effondre).
- **L'univers lui appartient.** Pour tout ce qui touche au lore (nouveau boss, nouvelle race, nom de personnage, faction), propose et demande-lui ; n'invente pas en silence. Quand il le demande, les ajouts du jeu vont dans l'onglet « Wasteland Defence » de la Bible, jamais ailleurs.
- **Quand il demande une stratégie ou une explication et dit « ne change rien au code »**, ne touche à rien.
- Quand il signale un problème, **reproduis-le d'abord** (simulation ou navigateur), explique la vraie cause, puis corrige.
- Après un changement : tests, build, commit en français, push sur `main` (la mise en ligne est automatique), puis un résumé court avec les chiffres d'équilibrage avant/après.

## Règles de design à respecter

- **Le jeu doit être dur.** Les héros meurent pour de bon (30 %), le mur à 0 = fin de partie. Il préfère perdre que s'ennuyer.
- **Ressources rares.** « Trop de ressources trop rapidement réduit l'impression d'être dans une zone de guerre. » Les bâtiments montent lentement, c'est voulu.
- **L'or est la ressource qui guide le choix des sorties.** Ne change pas l'or des récompenses sans le lui demander.
- **La Bible ne change pas pour le jeu.** Les arbres d'évolution existent dans le jeu, mais la Bible garde ses règles (un fermier peut étudier la magie et devenir apprenti). Les classes du palier 5 (Ravager, Archmage, Saint) sont réservées à un événement spécial.
- Le combat se fait sur une ligne horizontale, pas une grille (la grille est pour un autre jeu de Gabriel).
- Chaque troupe se bat comme un seul bloc ; les héros sont des unités uniques nommées.
- Pixel art 32×32 dessiné par le code ; Gabriel peut retoucher les PNG lui-même.

## Pile technique et commandes

Vite + Phaser 3 + TypeScript, tests Vitest.

```
npm run dev        # jeu en local
npm test           # tous les tests (doivent passer avant un push)
npm run build      # vérification des types + build
npm run sprites    # génère les sprites manquants (--force pour tout redessiner)
```

GitHub Actions (`.github/workflows/deploy.yml`) teste, construit et publie sur GitHub Pages à chaque push sur `main`.

## Architecture

- `src/data/` — données pures : classes (42, rôle, palier, modificateurs de stats), stats, ressources, bâtiments, monstres, chapitres 1 à 3, évolutions, passifs, équipement, ordres de bataille, noms.
- `src/game/` — logique pure et testable, sans Phaser :
  - `state.ts` état de partie, vagues (tous les 3 jours, majeure tous les 10) ;
  - `economy.ts` production, entretien, fin de journée ;
  - `battle.ts` moteur d'auto battler (ligne 0–100, jauge d'action, Volonté et peur, mur, tour, huile, passifs) ;
  - `horde.ts` générateur de hordes (budget, plafond de 10 monstres, hordes aguerries, renfort tardif) ;
  - `vague.ts` (horde du jour ou révélée d'avance), `evenements.ts` (événements de colonie : ajouter une entrée à `EVENEMENTS`), `forge.ts` (pièces, usure, pièces uniques), `ordres.ts` (ordres disponibles) ;
  - `sorties.ts`, `aftermath.ts` (XP, morts, blessures, butin, exploits), `units.ts`, `tavern.ts`, `evolution.ts`, `passifs.ts`, `save.ts`.
- `src/scenes/` — écrans Phaser (Colonie, Ville/Défenses, Taverne, Armée, Sorties, Combat, Évolution, Passif, Événement, Forge, Fin de partie), `sprites.ts`, `ui.ts` (sauvegarde automatique).
- `tools/sprites.mjs` — dessine les sprites en code dans `public/sprites` ; n'écrase jamais un PNG existant sans `--force`.
- `tests/` — un fichier par système.

Sauvegarde : `localStorage['wasteland-bastion:partie']`, version 1 ; `completer()` ajoute les champs manquants, garde les anciennes sauvegardes compatibles.

## Équilibrer

Ne règle jamais à l'œil. Écris un test temporaire (`tests/_sim.test.ts`) qui joue 100 à 200 combats avec `creerCombat` + `resoudre` et note le % de victoires et de PV perdus, avant et après. Supprime-le avant le commit.

- Teste plusieurs armées : une armée de début (fermiers, hunters), une de milieu (guard, healer, knight, exorcist niv. 3–4), une de fin.
- Gabriel peut te donner sa sauvegarde (`copy(localStorage.getItem('wasteland-bastion:partie'))` dans la console) : c'est la meilleure référence.
- Vérifie le début de partie : le premier mois doit rester tel quel sauf demande.
- Repères actuels : `FORCE_MONSTRES` 1,15 ; budget de horde 6 + 4 × jour ; renfort tardif +3,5 %/jour après le jour 40 (majeures : renfort ^ 0,7, chefs : racine du renfort) ; niveaux des héros +10 % jusqu'au niveau 10 puis +3 %.

## Vérifier dans le navigateur

Pour un changement visible, lance `npm run build && npx vite preview` et regarde l'écran (Playwright ou à la main) : placement, combat, rapport de fin, débordements de texte.
