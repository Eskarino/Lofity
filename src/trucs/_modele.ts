/**
 * MODÈLE : copie ce fichier dans le bon dossier (melodie/, basse/...), renomme-le sans le « _ »,
 * et c'est tout. Il sera tiré au sort dans certains morceaux et apparaîtra dans le catalogue.
 */
import { definirInstrument, plaquer, type Note } from '@/kit'

export default definirInstrument({
  id: 'modele', // unique
  nom: 'Modèle',
  role: 'accords', // accords | basse | batterie | melodie (pour un bruit de fond : definirTexture, voir texture/vinyle.ts)
  frequence: 1, // poids face aux autres du même rôle
  retard: 5, // millisecondes de nonchalance

  // Ce qui rend chaque morceau unique (à garder AVANT les champs qui utilisent `moi`)
  creer: (alea) => ({ contretemps: alea.chance(0.5) }),

  // Quoi jouer : les notes d'une mesure de 4 temps
  jouer(m, moi, alea): Note[] {
    if (m.energie < 0.5) return m.accords.flatMap((a) => plaquer(m, a.t, a.d * 0.9, 0.6)) // calme : l'accord tenu
    return [0, 2].flatMap((t) => plaquer(m, moi.contretemps ? t + 0.5 : t, 1, alea.entre(0.5, 0.7)))
  },

  // Quel son : une note à la fois
  sonner(son, { h, v }) {
    son.onde({ type: 'triangle', freq: son.freq(h), niveau: v * 0.2, attaque: 0.01, declin: 0.8, relache: 0.3 })
  },
})
