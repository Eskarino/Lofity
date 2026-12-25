# Lofity

De la musique lofi inventée en direct, sans fin, dans le navigateur. Aucun fichier audio : chaque son est fabriqué, chaque note est tirée au sort selon des règles. Une graine donne toujours le même morceau. En ligne : https://lofity.tibop.fr

Lofity est le petit frère de [Pixity](https://github.com/Eskarino/pixity) : même esprit, même façon d'ajouter des choses.

## Lancer

Double-clic sur `Lancer Lofity.bat`, ou `npm ci` puis `npm run dev`.

- L'adresse retient la graine et les réglages : `?graine=42&pluie=0.6&energie=0.3&lumiere=0.4`.
- `catalogue.html` fait écouter chaque instrument, texture ou suite d'accords, seul ou avec les autres. `catalogue.html?truc=guitare` ouvre directement le bon.
- Clavier : espace pour lire ou mettre en pause, flèche droite pour passer.

## Ajouter un instrument

Copier `src/trucs/_modele.ts` dans `src/trucs/<role>/`, sans le « _ ». C'est tout : il est découvert tout seul.

| Champ | Rôle |
|---|---|
| `id`, `nom`, `role` | `accords`, `basse`, `batterie` ou `melodie`. Un morceau a un instrument par rôle |
| `frequence` | Poids face aux autres du même rôle |
| `creer(alea, { tempo })` | Ce qui rend chaque morceau unique. Résultat passé partout sous le nom `moi`. À écrire avant les champs qui l'utilisent |
| `jouer(mesure, moi, alea)` | Les notes d'une mesure : `{ t, d, h, v }`, soit début et durée en temps (de 0 à 4), hauteur MIDI, force de 0 à 1 |
| `sonner(son, note, moi)` | Fabrique le son d'une note |
| `niveau`, `retard` | Volume, et retard en millisecondes |

Écrire droit : le balancement et les petites imperfections sont ajoutés à tout le monde ensuite.

### Ce que contient `mesure`

`accords` (un ou deux), `ensuite` (l'accord d'après, pour y mener), `section`, `rang` et `sur` (place dans la section), `energie`. Un accord donne `notes` (à plaquer), `fondamentale` (pour la basse), `classes` (ses notes sans octave) et `gamme` (ce qui sonne bien dessus).

### Les outils de `son`

| Outil | Pour |
|---|---|
| `onde` | Une onde simple, avec glissé, vibrato et filtre |
| `cloche` | Pianos électriques, cloches, boîtes à musique |
| `corde` | Cordes pincées |
| `bruit` | Percussions, souffle, attaques |

Tous acceptent `niveau`, `attaque`, `declin`, `relache`, `tenue`, `apres` (en secondes).

### Les raccourcis du kit

`plaquer` (un accord), `accordA` (l'accord à cet instant), `inventerChant` et `chanter` (une mélodie qui se répète et varie), `coup` et `frapper` (les fûts de `futs.ts`).

## Ajouter une suite d'accords

Un fichier dans `src/grilles/`. Chaque accord est `[écart en demi-tons avec la tonique majeure, type]` ; une mesure en contient un ou deux. Une suite mineure part de 9.

```ts
export default definirGrille({
  id: 'deux-cinq-un', nom: 'Deux-cinq-un', frequence: 1,
  mesures: [[[2, 'm9']], [[7, '13']], [[0, 'maj9']], [[9, 'm9']]],
  repos: [0, 'maj9'], // l'accord de fin
})
```

Types : `maj7`, `maj9`, `6/9`, `m7`, `m9`, `m11`, `m7b5`, `7`, `9`, `13`, `7b9`, `dim7`.

## Ajouter une texture

`definirTexture` dans `src/trucs/texture/` : `duree` en secondes, et `remplir(canal, taux, alea)` qui calcule la boucle. La jonction est fondue toute seule. `suit: 'pluie'` lie le volume au réglage du même nom.

## L'utiliser dans un autre projet

Le site publie `lofity.js`, qu'un autre site peut charger directement. [Pixity](https://pixity.tibop.fr) fait comme ça : un instrument ajouté ici s'entend là-bas aussitôt.

```ts
const { creerLofity } = await import('https://lofity.tibop.fr/lofity.js')
const musique = await creerLofity()
musique.jouer(42) // depuis un clic : les navigateurs l'exigent
musique.regler({ pluie: 0.8, energie: 0.2, lumiere: 0.3 })
```

Ces noms sont utilisés en ligne : en ajouter, oui ; les renommer ou les retirer casserait la musique de Pixity (`tests/porte.test.ts` y veille).
