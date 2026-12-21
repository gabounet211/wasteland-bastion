# Wasteland Bastion

Une colonie installée au cœur du Wasteland (le Whorag), dans l'univers de la *Bible de l'univers*.
Le joueur gère la colonie, recrute des armées et des héros, puis les combats se jouent en auto battler :

- **Vagues** : des hordes de monstres attaquent le mur de la colonie.
- **Sorties** : l'armée du joueur part affronter une armée ennemie dans le Wasteland.

## Jouer en ligne

**https://gabriel.desrochers.space/wasteland-bastion/** (ou https://gabounet211.github.io/wasteland-bastion/, qui redirige)

Mis à jour automatiquement à chaque push sur `main` (tests, build, puis GitHub Pages). La partie est sauvegardée dans le navigateur.

## Lancer le jeu en local

```bash
npm install
npm run dev   # lance le jeu
npm test      # teste les règles du jeu
```

## Sprites (pixel art 32×32)

Les images sont dans `public/sprites/`. Ce sont de simples PNG : ouvrez-les et retouchez-les dans n'importe quel logiciel de dessin (Aseprite, Piskel, GIMP, Photoshop…).

- **Personnages** : une bande de 4 images de 32×32 (128×32 px) : attente ×2, préparation, frappe. Ils regardent tous vers la droite ; le jeu retourne les monstres.
- **Capes des héros** (`hero-…-cape.png`) : dessinées en blanc et gris, le jeu les teinte selon la rareté du héros. Gardez-les claires.
- **Héros** : un sprite par rôle (`hero-tank`, `hero-melee`, `hero-distance`, `hero-mage`, `hero-soutien`).
- **Troupes** : `troop-<classe>.png`, affichées en petit groupe qui rétrécit avec les pertes.
- **Monstres** : un fichier par identifiant de monstre (`gobelinEclaireur.png`, `loupWasteland.png`, `squelette.png`, `liche.png`…). `phylactere.png` alterne deux lueurs.
- **Fixes** : `mur.png` (tuile répétée), `tour.png`, `huile.png`.
- **Décor** : `sol.png` (tuile de sol répétée), `decor.png` (4 éléments de 32×32 : arbre mort, rocher, ossements, buisson sec), posés au hasard à chaque combat.

Les sprites ont été dessinés en code par `tools/sprites.mjs`. `npm run sprites` recrée seulement les fichiers **manquants** : vos retouches ne sont jamais écrasées (sauf avec `npm run sprites -- --force`). Pour revenir au dessin d'origine d'un sprite, supprimez son PNG puis relancez `npm run sprites`.

## Structure

| Dossier | Rôle |
|---|---|
| `src/data` | Données de l'univers (classes et paliers, monstres, bâtiments) |
| `src/game` | Logique du jeu en TypeScript pur, sans Phaser |
| `src/scenes` | Scènes Phaser (ville, combat) |
| `public/sprites` | Sprites pixel art (PNG modifiables) |
| `tools/sprites.mjs` | Générateur des sprites d'origine |

## Feuille de route

1. ~~Squelette : Vite + Phaser + TypeScript, boucle ville → combat~~
2. ~~Gestion de la colonie : ressources, bâtiments en liste, production par jour~~
3. ~~Recrutement : taverne (héros par rareté, salaires), caserne (troupes à regarnir, améliorées en bloc)~~
4. ~~Moteur d'auto battler : placement avant/arrière, troupes en bloc, Volonté et peur, combat animé~~
5. ~~Vagues sur le mur : mur ciblable (sa chute = fin de partie), tour d'archers, huile bouillante, glyphes, horde majeure tous les 10 jours, mort et blessures des héros~~
6. ~~Sorties : une par jour, destinations (camp, chasse, ruines), absence des participants, chapitre 1 de la Bible en 10 niveaux~~
7. ~~Évolution des héros (Sanctuaire d'ascension, arbres du jeu, palier 5 réservé), sauvegarde, difficulté, mise en ligne~~
8. ~~Sprites pixel art 32×32, animations de combat et décor~~
9. ~~Chapitre 2 : la légion du Fossoyeur (liche au service des vampires), morts-vivants, phylactère~~
10. ~~Passifs des héros : 29 passifs (communs et par rôle), débloqués aux niveaux impairs et par des exploits, choix parmi 3~~
11. ~~Stats propres aux 42 classes (forces et faiblesses), frappes enchantées (la Compréhension renforce chaque coup)~~
12. ~~Fin de partie : hordes qui choisissent des monstres plus forts, renfort chaque jour après le jour 40, squelettes archers et loups squelettes (qui plongent sur la ligne arrière), niveaux des héros ralentis après 10~~
