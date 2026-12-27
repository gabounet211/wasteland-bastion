# Wasteland Bastion — historique du projet

Résumé de la conversation où le jeu a été construit avec Claude (décembre 2026), pour reprendre le travail dans Claude Code. Les consignes de travail sont dans `CLAUDE.md`.

## La vision

Gabriel voulait voir à quelle vitesse on peut faire un petit jeu de contrôle d'armée et de gestion de ville, dans le territoire des monstres de son univers (le Wasteland, que vampires et monstres intelligents appellent Whorag). Une colonie au cœur du Wasteland recrute des héros et des troupes, protège son mur contre des hordes, et lance des sorties armée contre armée. Les combats sont en auto battler.

Ce qu'il a dit après avoir joué :
- « Les bâtiments n'upgradent pas rapidement, mais je trouve ça bien. Trop de ressources trop rapidement réduit l'impression d'être dans une zone de guerre. »
- « J'aime le fait que le jeu est dur. »
- « J'ai sincèrement plus de plaisir à jouer que prévu. »
- L'or est la ressource qui guide le plus ses choix de sorties.

## Les étapes, dans l'ordre

| Étape | Ce qui a été fait |
| --- | --- |
| 1 | Projet Vite + Phaser 3 + TypeScript, dépôt GitHub `gabounet211/wasteland-bastion` |
| 2 | Ressources (or, bois, pierre, nourriture, puis os et vestiges), bâtiments en liste, production et entretien |
| 3 | Classes et stats (PV, Attaque, Défense, Vitesse, Volonté, Compréhension), héros uniques nommés, troupes de 10 soldats, taverne (offres du jour, coût et salaire) |
| 4 | Moteur d'auto battler sur une ligne, placement Avant / Arrière, peur et hésitation |
| 5 | Mur dans les combats, tour d'archers, huile bouillante, glyphes de garde ; mort définitive (30 %) ou blessure de 2 à 4 jours ; mur à 0 = fin de partie |
| 6 | Sorties : une par jour, armée absente pendant la sortie ; destinations histoire, camp, chasse, ruines ; chapitre 1 de la Bible en 10 niveaux (le chef gobelin) |
| 7 | Arbres d'évolution au Sanctuaire (niveaux 3, 5, 7), sauvegarde automatique, escorte du chef renforcée, mise en ligne sur GitHub Pages |
| 8 | Sprites pixel art 32×32 dessinés en code, animés, décor de champ de bataille |
| 9 | Chapitre 2 : la légion du Fossoyeur, une liche au service de vampires (pas Elwen, qui appartient au SOH) ; squelettes, zombies, goules, gardiens d'avant la catastrophe, phylactère |
| 10 | Bouton Abandonner la partie |
| 11 | 29 passifs de héros débloqués aux niveaux impairs et par des exploits, choix parmi 3, définitifs ; 1 à 4 emplacements selon la rareté ; le premier est toujours commun (sauf exploit) |
| 12 | Stats propres aux 42 classes (bonus et malus sur la base du rôle) ; frappes enchantées : la Compréhension ajoute des dégâts |
| 13 | Pagination de la taverne et de l'armée, bouton de passif compact |
| 14 | Or des sorties proportionnel à la difficulté et à la durée ; hordes aguerries au plafond de 10 monstres ; récompenses plafonnées par chapitre (jour 25, puis 50) contre le farm |
| 15 | Fossoyeur : portée 38 et sorts de zone (il ignorait la ligne arrière) |
| 16 | Fin de partie plus dure (voir plus bas), squelettes archers et loups squelettes, niveaux des héros ralentis après 10 |
| 17 | Le Maître du sceau, sa cour (serviteurs asservis, chauves-souris géantes) et le chapitre 3 en 10 niveaux ; pouvoirs des monstres annoncés avant le combat |
| 18 | Événements de colonie : 10 choix sans bonne réponse, dont 3 liés à un chapitre, et 2 suites différées |
| 19 | La forge : 7 pièces en os et en vestiges, 3 pièces uniques laissées par les chefs, usure quand une pièce change de porteur |
| 20 | Ordres de bataille (4 ordres, un changement par combat), placement en pages au-delà de 7 unités |

## Les systèmes tels qu'ils sont aujourd'hui

**Colonie.** Bâtiments : mur, ferme, scierie, carrière, comptoir (niveau 1 au départ), taverne, caserne (nombre de troupes), sanctuaire, tour, huile, glyphes. PV du mur = 150 + 100 × niveau. Coûts qui croissent avec le niveau ; les glyphes et le sanctuaire coûtent des vestiges.

**Héros et troupes.** Stats = base du rôle × multiplicateur de palier [1 ; 1,5 ; 2,2 ; 3,2 ; 4,5] (Vitesse en racine), puis modificateurs de classe. Niveau : +10 % par niveau jusqu'au 10, puis +3 %. XP pour un niveau = 20 × niveau. Une troupe se bat en un bloc ; ses dégâts montent avec l'effectif ; on la regarnit avec de l'or et de la nourriture.

**Combat.** Ligne 0–100. Chaque unité avance vers l'ennemi le plus proche et agit quand sa jauge (+Vitesse par tick) atteint 30. Dégâts = Attaque − ½ Défense (+ Compréhension × 0,3, ou × 0,5 pour un mage). Portées : tank/mêlée 4, distance 35, mage 30, soutien 25. Peur : les monstres qui inspirent la peur baissent la Volonté ; sous 4, une unité peut hésiter. Les morts-vivants ont 99 en Volonté et subissent ×1,5 des exorcists, clerics et inquisitors. Les loups squelettes plongent sur les tireurs, mages et soigneurs.

**Hordes.** Vague tous les 3 jours, horde majeure avec un chef tous les 10 jours. Budget = 6 + 4 × jour, 10 monstres au plus. Plus le budget par place est gros, plus la horde choisit des monstres forts. Au plafond, le surplus renforce les monstres (PV et Attaque × √(prévu / dépensé)). Après le jour 40 : +3,5 % par jour (majeures : renfort ^ 0,7 ; un chef : racine du renfort). `FORCE_MONSTRES` = 1,15 sur tous les monstres.

**Histoire.** Chapitre 1 (gobelins, chef gobelin, 10 niveaux), chapitre 2 (légion du Fossoyeur, 10 niveaux, se termine en brisant le phylactère). Pendant un chapitre, les hordes viennent de sa faction ; une fois l'histoire finie, elles viennent au hasard des trois. Chapitre 3 (la cour du Maître du sceau, 10 niveaux) : ses hordes ont une force propre, multipliée par le renfort tardif du jour. Un chef mort est remplacé dans les majeures (chef gobelin → guerrier gobelin, Fossoyeur et Maître du sceau → gardien).

**Sorties.** Une par jour. Or = arrondi(1,6 × budget × durée / 5) au multiple de 5. Le jour qui fixe les récompenses est plafonné par le chapitre (25 au chapitre 1, 50 au chapitre 2) pour que stagner ne rapporte pas plus.

## L'équilibrage, et pourquoi

- Les tireurs et les soigneurs dominaient → Vitesse en racine du palier, jauge des soins ×1,6.
- Le chef gobelin se faisait exploiter à distance → portée 38 et frappe de zone.
- Les modificateurs de classe ont rendu l'armée plus forte → `FORCE_MONSTRES` 1,15.
- Un joueur pouvait rester au chapitre 1 et farmer les ruines (≈ 24 000 or en 70 jours) → hordes aguerries + plafond des récompenses (≈ 14 000).
- Le Fossoyeur restait passif face à une ligne arrière seule → portée 38, sorts de zone, attaque 30 → 20.
- Au jour 96, l'armée de Gabriel (8 héros niv. 14 à 22, paliers élevés, 3 skalds soigneurs) ne perdait rien → composition des hordes, renfort tardif, nouveaux monstres, niveaux ralentis. Résultat simulé sur sa sauvegarde : vague de la légion au jour 96 de 0 % à environ 22 % de PV perdus, ruines de 0 % à environ 42 %.

## La partie de référence de Gabriel (jour 96)

Chapitre 20 (les deux chapitres finis). Héros : Lucio (marksman 17), Thalion et Wendel (skalds 22), Hilda (skald 21), Kael (knight 17), Nerys (paladin 17), Cassia (juggernaut 14), Brokk (duelist 22). Troupes : farmers 8, hunters 8, herb gatherers 9. Mur 2, tour 2, huile 4, glyphes 5. Lucio et Brokk font plus de la moitié des dégâts.

## Le Maître du sceau (chef de fin de partie)

Choisi avec Gabriel : le noble vampire au sceau de cire noire, que servait le Fossoyeur. Il vient se servir lui-même, la colonie est sa réserve de sang. Il s'appelle **Casimir Voronth** (choisi par Gabriel) : au mur on ne connaît que son titre, son nom est révélé au niveau 7 du chapitre 3, puis au combat final. Ce n'est **pas** le lord vampire du projet de webtoon. Les vampires sont une race vivante : ni lui ni sa cour ne sont des morts-vivants, les exorcists n'ont pas de bonus.

- **Soif** : récupère 50 % des PV qu'il fait perdre (chauves-souris : 30 %), jamais sur le mur.
- **Forme de brume** : contourne la ligne avant à double vitesse, vise tireurs, mages et soigneurs.
- **Marque de sang** : sa victime reçoit moitié moins de soins pendant 40 ticks.
- Vaincu au mur, il se replie ; il ne meurt qu'au dernier niveau du chapitre 3.
- Les restes de la légion (squelettes archers, goules, gardiens) complètent la cour, tirés moins souvent (poids 0,3).

Simulé avec une reconstitution de l'armée de Gabriel (passifs supposés) au jour 100 : majeure sans chef 100 % de victoires et 11 % de PV perdus ; avec le Maître 82 % et 56 % ; vague ordinaire de la cour 98 % et 32 % (légion : 92 % et 32 %). Combat final du chapitre 3 : 96 % et 68 %.

**À surveiller :** une armée moyenne (6 héros niv. 10-11) gagne 82 % des majeures du Maître au jour 60, mais 26 % au jour 70 (Fossoyeur : 71 %). Une fois le Maître mort, un gardien mène les hordes majeures : Gabriel garde ça pour le moment (idée en réserve : un successeur de la maison Voronth, un peu plus fort à chaque fois).

## Événements de colonie

Certains matins, une carte bloque la colonie jusqu'au choix du joueur. Règles décidées avec Gabriel : environ un tous les 4 jours (4 au minimum, 5 en moyenne mesurée), jamais un jour de vague, rien avant le jour 5 ; un événement ne tue jamais un héros ; il peut coûter de l'or, jamais en donner. Les effets et les risques sont affichés, pas l'issue ; il y a toujours un choix gratuit.

- Partout : réfugiés (→ traître, 30 %), caravane en retard, brèche, fièvre, déserteur (→ imitateurs, 50 %), dispute, stèle ancienne (dès le jour 25 ; gardien réveillé, 35 %).
- Chapitre 1 : gobelin prisonnier. Chapitre 2 : tombes remuées. Chapitre 3 : la marque au cou.
- Une horde révélée est fixée d'avance et affichée en bas de la colonie. Brèche, horde furieuse et gardien réveillé disparaissent après la vague ; la baisse de Volonté dure un combat.

## La forge

Bâtiment de l'onglet Défenses (3 niveaux), avec son propre onglet pour forger et équiper. Chaque héros porte une arme et une armure. Règles décidées avec Gabriel :

- À la mort d'un héros, son équipement est récupéré si le combat est gagné, perdu sinon.
- Une pièce qui change de porteur perd un quart de son avantage (jamais de son défaut). La ranger ne permet pas de contourner cette règle.
- Une seule pièce forgée par jour.
- Chaque chef de chapitre laisse une pièce unique, une fois par partie (noms confirmés par Gabriel : Bâton au feu vert, Couronne du Fossoyeur, Sceau de cire noire). Les anciennes sauvegardes reçoivent celles des chefs déjà vaincus.

Mesures (armée du jour 96, équipement complet neuf) : majeure du jour 100 de 83 à 100 % de victoires, vague du jour 108 de 64 à 98 %, jour 115 de 29 à 71 %, jour 130 de 6 à 12 %. La forge fait gagner une dizaine de jours ; le renfort tardif (+3,5 %/jour) n'a pas été touché.

La Vitesse vaut très cher en combat : la Cuirasse ancienne à +25 % Défense, +10 % PV, −10 % Vitesse faisait perdre plus de vagues qu'elle n'en sauvait. Elle est à +35 % / +20 % / −10 %, bonne en ligne avant et mauvaise sur un soigneur.

## Ordres de bataille

Une consigne pour toute l'armée, choisie au placement et modifiable **une seule fois** pendant le combat. Ils s'apprennent à la fin du chapitre 1 (le début de partie ne change pas). Réglages dans `src/data/ordres.ts`.

| Ordre | Avantage | Défaut |
|---|---|---|
| Tenir le mur (vagues) | L'armée reste sous la tour et l'huile | Le mur encaisse 30 % de chaque coup en plus ; définitif |
| Protéger l'arrière | La ligne avant garde les alliés fragiles | −15 % de dégâts |
| Concentrer les tirs | Tireurs et mages visent celui qui a le moins de PV | −10 % de dégâts pour eux |
| Charger | +30 % de dégâts les 120 premiers ticks | +15 % de dégâts reçus |

Victoires mesurées (armée du jour 96, vagues des jours 105 à 111) : aucun ordre 67 %, protéger 78 %, concentrer 72 %, charger 78 %, tenir 13 % avec un mur niveau 2 et 63 % avec un mur niveau 7, mais presque aucun héros ne tombe (5,3 sans ordre).

Failles trouvées et fermées : sans défaut, « Tenir » gagnait 97 % ; « Tenir » puis un autre ordre gagnait 99 % (d'où : on ne quitte plus le mur) ; « Protéger » puis « Concentrer » gagnait 98 % (d'où : l'armée se réorganise 10 ticks sans agir après un changement, sauf pour se replier au mur). « Viser leurs tireurs » a été écarté : il faisait perdre.

## Idées en réserve

- **Profondeur (proposé) :** éclaireurs, liens entre héros, nuits spéciales.

- **Pression de l'histoire :** la légion attaque après un certain jour même si le chapitre 1 n'est pas fini, ou le chef gobelin recrute avec le temps (Gabriel était d'accord pour y revenir).
- Vérifier les vagues gobelines tardives : après l'histoire, la faction est tirée au hasard, et le réglage de fin de partie a été calibré sur la légion.
- L'événement spécial du palier 5 (Ravager, Archmage, Saint).
- Des sprites propres à chaque classe (aujourd'hui, un sprite par rôle et par palier).
- Le nom « Fossoyeur » est provisoire dans la Bible.
