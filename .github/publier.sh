#!/usr/bin/env bash
# Remplace le contenu de la branche « ovh » par celui de dist/, en gardant son historique.
set -euo pipefail
version=$(git rev-parse --short HEAD)
cible=$(mktemp -d)/site
if git ls-remote --exit-code --heads origin ovh >/dev/null; then
  git fetch --depth=1 origin ovh
  git worktree add -B ovh "$cible" FETCH_HEAD
else
  git worktree add --orphan -b ovh "$cible"
fi
find "$cible" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r dist/. "$cible"/
# Dit quelle version est en ligne, et garantit que chaque envoi réveille l’hébergeur.
echo "$version" > "$cible/version.txt"
cd "$cible"
git add -A
if git diff --cached --quiet; then echo "Rien de nouveau à publier."; exit 0; fi
git -c user.name="Lofity" -c user.email="actions@users.noreply.github.com" commit -qm "Site construit depuis $version"
git push origin ovh
