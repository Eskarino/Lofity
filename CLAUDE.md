# Lofity

Générateur de musique lofi, sans fin, dans le navigateur. TypeScript, Web Audio, Vite, Vitest, aucune autre dépendance. En ligne : https://lofity.tibop.fr

Le `README.md` explique comment ajouter un instrument, une suite d'accords ou une texture : le lire avant d'ajouter quoi que ce soit, et le tenir à jour.

Petit frère de Pixity, une ville pixel art vivante (https://github.com/Eskarino/pixity, souvent à côté dans `../Pixity`). Même esprit : en cas de doute sur une façon de faire, regarder comment Pixity a résolu la question. Les deux projets restent indépendants ; `src/lofity.ts` est la porte par laquelle Pixity joue cette musique, chargée en direct depuis https://lofity.tibop.fr/lofity.js : ne jamais y renommer ou retirer quelque chose.

## Avec l'utilisateur

- `BACKLOG.md` liste ce qui reste à faire, de son côté et du tien : le lire en début de session, le tenir à jour.
- Répondre en français, en tutoyant, sans jargon inutile, ni informatique ni musical. Il teste souvent depuis son téléphone.
- « Ajoute X » veut dire : le faire, le tester, le mettre en ligne, puis donner le lien. Pour un son, donner le lien du catalogue qui le fait entendre seul.
- Claude ne peut pas écouter. Le dire, mesurer ce qui se mesure, et demander ce que ça donne à l'oreille.
- Envoyer sur `main` sans redemander si types, tests et build passent. Depuis une session cloud, pousser sur une branche `claude/...` : le pipeline la teste, la fusionne dans `main` et la met en ligne tout seul. Pas besoin de pull request.
- Demander avant : si un test casse, si la demande est ambiguë, si une info personnelle serait exposée, ou si ça touche autre chose que Lofity.
- Le dépôt est public. Ni mail personnel, ni mot de passe, ni adresse de webhook, y compris dans l'auteur des commits : utiliser une adresse `noreply`.

## Commandes

- `npm ci` puis `npm run dev` : le site sur http://localhost:5173 (ou le port suivant si Pixity tourne déjà)
- `npx tsc --noEmit`, `npm test`, `npm run build` : les trois doivent passer avant tout envoi

## Mise en ligne

Un push sur `main` ou sur `claude/...` lance `.github/workflows/deployer.yml` : tests, build, puis `dist/` est rangé dans la branche `ovh`, que l'hébergeur récupère. Compter environ une minute, puis vérifier que https://lofity.tibop.fr/version.txt donne le commit envoyé. Ne jamais modifier la branche `ovh` à la main. `public/.htaccess` redirige http vers https.

## Principes à respecter

- **Un fichier = un truc**, dans `src/trucs/<role>/` ou `src/grilles/`. Il est découvert tout seul : aucune liste à modifier.
- **Personne ne connaît personne.** Un instrument n'écoute que la mesure (accords, énergie, section). Il ne cite jamais l'`id` d'un autre. Un besoin nouveau devient une capacité générale (`pompe`, `suit`, `energie`...), pas un cas particulier.
- **Même graine, même morceau.** Tout hasard passe par `Alea`, jamais `Math.random()` (sauf le bouton « Au hasard »). Ajouter un truc ne change que les morceaux qu'il remporte.
- **Composer ignore le son** : `src/moteur` n'importe rien de `src/son`, sauf des types. Un morceau s'écrit et se teste sans navigateur.
- Titres des morceaux : anglais ou japonais. Interface, code et commentaires : français.
- Une seule version pour ordinateur et téléphone.

## Repères

- `src/moteur/` : `types.ts` (ce qu'un truc peut déclarer), `harmonie.ts` (accords), `composer.ts` (structure, tirages, imperfections)
- `src/son/` : `atelier.ts` (outils pour fabriquer un son), `studio.ts` (mixage, grain, réglages en direct), `lecteur.ts` (enchaînement, et `calculer` pour mesurer un extrait)
- `src/kit/` : ce qu'un truc importe
- `src/pages/` : le lecteur, la chambre en pixel art, le catalogue

## Vérifier un son

`calculer(morceau, { depuis, mesures, seul: 'basse' })` rend un extrait dans un `AudioBuffer`, à lancer dans un navigateur (Playwright, installé hors du projet). Quelques mesures à la fois : un morceau entier sature la mémoire. Repères sur un refrain, volume à fond :

- ensemble autour de -14 dB en moyenne, crêtes sous -1 dB ;
- accords et batterie vers -17, basse vers -17 à -19, mélodie vers -20, grain vers -36.

Une basse trop grave ne s'entend pas sur un téléphone : lui garder un peu de son une octave au-dessus.
