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

## Structure

| Dossier | Rôle |
|---|---|
| `src/data` | Données de l'univers (classes et paliers, monstres, bâtiments) |
| `src/game` | Logique du jeu en TypeScript pur, sans Phaser |
| `src/scenes` | Scènes Phaser (ville, combat) |

## Feuille de route

1. ~~Squelette : Vite + Phaser + TypeScript, boucle ville → combat~~
2. ~~Gestion de la colonie : ressources, bâtiments en liste, production par jour~~
3. ~~Recrutement : taverne (héros par rareté, salaires), caserne (troupes à regarnir, améliorées en bloc)~~
4. ~~Moteur d'auto battler : placement avant/arrière, troupes en bloc, Volonté et peur, combat animé~~
5. ~~Vagues sur le mur : mur ciblable (sa chute = fin de partie), tour d'archers, huile bouillante, glyphes, horde majeure tous les 10 jours, mort et blessures des héros~~
6. ~~Sorties : une par jour, destinations (camp, chasse, ruines), absence des participants, chapitre 1 de la Bible en 10 niveaux~~
7. ~~Évolution des héros (Sanctuaire d'ascension, arbres du jeu, palier 5 réservé), sauvegarde, difficulté, mise en ligne~~
