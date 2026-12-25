/**
 * La porte d'entrée pour un autre projet :
 *
 *   const musique = await creerLofity()
 *   musique.jouer(42)                          // depuis un clic
 *   musique.regler({ pluie: 0.8, energie: 0.2, lumiere: 0.3 })
 *
 * En ligne sur https://lofity.tibop.fr/lofity.js. Pixity s'en sert : ne rien y renommer ni retirer
 * (`jouer`, `pause`, `reprendre`, `passer`, `regler`, `enLecture`, `surMorceau`).
 */
import { chargerBibliotheque } from '@/moteur/registre'
import { Lecteur } from '@/son/lecteur'

export async function creerLofity(): Promise<Lecteur> { return new Lecteur(await chargerBibliotheque()) }
export type { Lecteur }
export type { Reglages } from '@/son/studio'
