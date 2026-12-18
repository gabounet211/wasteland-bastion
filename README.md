# Wasteland Bastion

Une colonie installée au cœur du Wasteland (le Whorag), dans l'univers de la *Bible de l'univers*.
Le joueur gère la colonie, recrute des armées et des héros, puis les combats se jouent en auto battler :

- **Vagues** : des hordes de monstres attaquent le mur de la colonie.
- **Sorties** : l'armée du joueur part affronter une armée ennemie dans le Wasteland.

## Lancer le jeu

```bash
npm install
npm run dev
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
3. Recrutement : unités et héros par palier de rareté
4. Moteur d'auto battler (partagé entre vagues et sorties)
5. Vagues de hordes sur le mur
6. Sorties armée contre armée
7. Évolution des classes et équilibrage
