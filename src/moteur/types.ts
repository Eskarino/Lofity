import type { Atelier } from '@/son/atelier'
import type { Alea } from './hasard'

/** Ce que chacun fait dans l'orchestre. Un morceau a un seul truc par rôle, sauf les textures qui s'additionnent. */
export const ROLES = ['accords', 'basse', 'batterie', 'melodie', 'texture'] as const
export type Role = (typeof ROLES)[number]
export type RoleJoue = Exclude<Role, 'texture'>

export type Intervalle = [min: number, max: number]

/** Une note, placée en temps (noires) depuis le début de sa mesure. Écrire droit : le balancement est ajouté ensuite. */
export interface Note {
  t: number
  /** Durée, en temps */
  d: number
  /** Hauteur MIDI (60 = do central). Sans importance pour une percussion. */
  h: number
  /** Force, de 0 à 1 */
  v: number
  /** Percussion : quel fût */
  voix?: string
  /** Fait s'effacer un instant accords et mélodie (0 à 1) : le « pompage » de la grosse caisse. */
  pompe?: number
}

/** L'accord du moment. Tout le monde s'y accorde, sans savoir qui le joue. */
export interface Accord {
  t: number
  d: number
  nom: string
  /** Note de basse */
  fondamentale: number
  /** Notes à plaquer au milieu du clavier, proches de celles de l'accord d'avant */
  notes: number[]
  /** Les notes de l'accord, sans octave (0 à 11) */
  classes: number[]
  /** Les notes qui sonnent bien dessus, sans octave */
  gamme: number[]
}

export type TypeSection = 'intro' | 'couplet' | 'refrain' | 'pause' | 'fin'

export interface Mesure {
  numero: number
  section: TypeSection
  /** Rang dans la section, et nombre de mesures de la section */
  rang: number
  sur: number
  /** De 0 (presque rien) à 1 (tout le monde joue) */
  energie: number
  accords: Accord[]
  /** Premier accord de la mesure d'après : pour y mener */
  ensuite: Accord
}

/** Ce qu'un truc sait du morceau quand on le crée. */
export interface Cadre { tempo: number }

interface Commun<D> {
  id: string
  nom: string
  /** Rôle joué : poids face aux autres du même rôle. Texture : chance d'être là (0 à 1). */
  frequence: number
  /** Tire au sort ce qui rend chaque morceau unique. À écrire avant les champs qui utilisent `moi`. */
  creer?(alea: Alea, cadre: Cadre): D
  /** Volume, 1 par défaut */
  niveau?: number
}

export interface DefInstrument<D = any> extends Commun<D> {
  role: RoleJoue
  /** Les notes d'une mesure. */
  jouer(mesure: Mesure, moi: D, alea: Alea): Note[]
  /** Fabrique le son d'une note. */
  sonner(son: Atelier, note: Note, moi: D): void
  /** Retard sur le temps, en millisecondes : ce qui donne l'air nonchalant. */
  retard?: number
}

export interface DefTexture<D = any> extends Commun<D> {
  role: 'texture'
  /** Longueur de la boucle, en secondes */
  duree: number
  /** Remplit une oreille de la boucle (valeurs de -1 à 1), `taux` valeurs par seconde. */
  remplir(canal: Float32Array, taux: number, alea: Alea, moi: D): void
  /** Toujours là, mais son volume suit ce réglage (« pluie »). */
  suit?: 'pluie'
}

export type DefTruc = DefInstrument | DefTexture
export function definirInstrument<D>(def: DefInstrument<D>): DefInstrument { return def }
export function definirTexture<D>(def: DefTexture<D>): DefTexture { return def }

/**
 * Une suite d'accords. Chaque mesure contient un ou deux accords : [écart en demi-tons avec la tonique, type].
 * Toujours compter depuis la tonique majeure : une grille mineure part donc de 9.
 */
export interface DefGrille {
  id: string
  nom: string
  frequence: number
  mesures: [degre: number, type: TypeAccord][][]
  /** L'accord sur lequel le morceau s'éteint */
  repos: [degre: number, type: TypeAccord]
}
export const definirGrille = (d: DefGrille) => d

export const TYPES_ACCORD = {
  maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], '6/9': [0, 4, 7, 9, 14],
  m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], m11: [0, 3, 10, 14, 17], m7b5: [0, 3, 6, 10],
  '7': [0, 4, 7, 10], '9': [0, 4, 7, 10, 14], '13': [0, 4, 10, 14, 21], '7b9': [0, 4, 7, 10, 13], dim7: [0, 3, 6, 9],
} as const
export type TypeAccord = keyof typeof TYPES_ACCORD
