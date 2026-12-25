import { Alea, hacher } from './hasard'
import { construireAccord, nomNote } from './harmonie'
import type { DefGrille, DefInstrument, DefTexture, DefTruc, Mesure, Note, Role, RoleJoue, TypeSection } from './types'

/** Un morceau entièrement écrit. Il ne contient aucun son : l'écrire ne demande pas de navigateur. */
export interface Morceau {
  graine: number
  titre: string
  /** Noires par minute */
  tempo: number
  tonalite: string
  grilles: DefGrille[]
  mesures: Mesure[]
  pistes: { truc: DefInstrument; moi: any; notes: Note[][] }[]
  textures: { truc: DefTexture; moi: any }[]
  /** Durée d'une mesure, puis du morceau, en secondes */
  dureeMesure: number
  duree: number
}

export interface Bibliotheque { trucs: DefTruc[]; grilles: DefGrille[] }

interface Section { type: TypeSection; mesures: number; energie: number; roles: RoleJoue[] }
const S = {
  intro: { type: 'intro', mesures: 4, energie: 0.3, roles: ['accords'] },
  entree: { type: 'intro', mesures: 4, energie: 0.4, roles: ['accords', 'melodie'] },
  couplet: { type: 'couplet', mesures: 8, energie: 0.6, roles: ['accords', 'basse', 'batterie'] },
  reponse: { type: 'couplet', mesures: 8, energie: 0.65, roles: ['accords', 'basse', 'batterie', 'melodie'] },
  refrain: { type: 'refrain', mesures: 8, energie: 0.9, roles: ['accords', 'basse', 'batterie', 'melodie'] },
  pause: { type: 'pause', mesures: 4, energie: 0.3, roles: ['accords', 'melodie'] },
  souffle: { type: 'pause', mesures: 4, energie: 0.45, roles: ['accords', 'basse'] },
  fin: { type: 'fin', mesures: 4, energie: 0.2, roles: ['accords', 'basse'] },
} satisfies Record<string, Section>
const FORMES: Section[][] = [
  [S.intro, S.couplet, S.refrain, S.pause, S.reponse, S.refrain, S.fin],
  [S.entree, S.couplet, S.refrain, S.couplet, S.souffle, S.refrain, S.fin],
  [S.intro, S.couplet, S.reponse, S.refrain, S.pause, S.refrain, S.fin],
  [S.intro, S.reponse, S.souffle, S.refrain, S.reponse, S.pause, S.refrain, S.fin],
]

const TITRES = [
  ['Rainy', 'Midnight', 'Sleepy', 'Neon', 'Paper', 'Quiet', 'Last', 'Warm', 'Slow', 'Blurry', 'Lonely', 'Velvet', 'Empty', 'Dusty', 'Lazy', 'Faded'],
  ['Window', 'Ramen', 'Train', 'Rooftop', 'Cat', 'Lantern', 'Coffee', 'Arcade', 'Umbrella', 'Homework', 'Balcony', 'Cassette', 'Crosswalk', 'Tea', 'Sunday', 'Vending Machine'],
]

/** Tirage par concours : chacun a une note qui ne dépend que de lui. Ajouter un truc ne change que les morceaux qu'il remporte. */
export function concours<T extends { id: string; frequence: number }>(graine: number, cle: string, candidats: T[]): T | undefined {
  let gagnant: T | undefined, min = Infinity
  for (const t of candidats) {
    const note = -Math.log((hacher(graine, cle, t.id) + 1) / 4294967297) / Math.max(1e-6, t.frequence)
    if (note < min) { min = note; gagnant = t }
  }
  return gagnant
}

/** Combien de graines la file d'attente parcourt : de 1 à 99 999. */
export const NB_GRAINES = 99999
/** Le saut n'a aucun diviseur commun avec NB_GRAINES : la file passe par toutes les graines avant d'en rejouer une. */
const SAUT = 61802
/** Le morceau qui suit celui-ci : la file d'attente aussi ne dépend que de la graine. */
export const graineSuivante = (graine: number) => 1 + ((graine - 1 + SAUT) % NB_GRAINES)

/** `impose` force un truc ou une grille par son id (utilisé par le catalogue). */
export function composer(graine: number, { trucs, grilles }: Bibliotheque, impose: Partial<Record<Role | 'grille', string>> = {}): Morceau {
  const alea = new Alea(graine, 'morceau')
  const tempo = alea.entier(68, 86), tonique = alea.entier(0, 11), balancement = alea.entre(0.12, 0.34)
  const forme = alea.choisir(FORMES)
  const titre = TITRES.map((mots) => alea.choisir(mots)).join(' ')

  // 1. Les accords : une grille pour les couplets, une autre (ou la même) pour les refrains.
  const forcee = grilles.find((g) => g.id === impose.grille)
  const couplet = forcee ?? concours(graine, 'couplet', grilles)!, refrain = forcee ?? concours(graine, 'refrain', grilles)!
  const mesures: Mesure[] = []
  let avant: number[] | undefined
  const accord = (a: DefGrille['repos'], t: number, d: number) => { const x = construireAccord(tonique, a, t, d, avant); avant = x.notes; return x }
  forme.forEach((s) => {
    const grille = s.type === 'refrain' ? refrain : couplet
    for (let i = 0; i < s.mesures; i++) {
      const degres = s.type === 'fin' && i === s.mesures - 1 ? [grille.repos] : grille.mesures[i % grille.mesures.length]!
      const d = 4 / degres.length
      mesures.push({ numero: mesures.length, section: s.type, rang: i, sur: s.mesures, energie: s.energie, accords: degres.map((x, k) => accord(x, k * d, d)), ensuite: null! })
    }
  })
  mesures.forEach((m, i) => { m.ensuite = (mesures[i + 1] ?? m).accords[0]! })
  const roles = forme.flatMap((s) => Array.from({ length: s.mesures }, () => s.roles))

  // 2. Chaque rôle est tenu par un truc, qui n'écoute que les accords et l'énergie.
  const pistes = (['accords', 'basse', 'batterie', 'melodie'] as const).flatMap((role) => {
    const dispo = trucs.filter((t): t is DefInstrument => t.role === role)
    const truc = dispo.find((t) => t.id === impose[role]) ?? concours(graine, role, dispo)
    if (!truc) return []
    const moi = truc.creer?.(new Alea(graine, truc.id, 'moi'), { tempo }) ?? {}
    const notes = mesures.map((m, i) => {
      if (!roles[i]!.includes(role)) return []
      const hasard = new Alea(graine, truc.id, 'mesure', i), geste = new Alea(graine, truc.id, 'geste', i)
      return truc.jouer(m, moi, hasard).filter((n) => n.t < 4).map((n) => humaniser(n, geste, tempo, balancement, truc.retard ?? 0))
    })
    return [{ truc, moi, notes }]
  })

  // 3. Le grain.
  const textures = trucs.filter((t): t is DefTexture => t.role === 'texture')
    .filter((t) => t.suit || t.id === impose.texture || new Alea(graine, 'texture', t.id).chance(t.frequence))
    .map((truc) => ({ truc, moi: truc.creer?.(new Alea(graine, truc.id, 'moi'), { tempo }) ?? {} }))

  const dureeMesure = 240 / tempo
  return { graine, titre, tempo, tonalite: nomNote(tonique), grilles: [...new Set([couplet, refrain])], mesures, pistes, textures, dureeMesure, duree: dureeMesure * mesures.length }
}

/** Personne ne joue pile sur le temps : une double croche sur deux traîne, et chaque geste tremble un peu. */
function humaniser(n: Note, alea: Alea, tempo: number, balancement: number, retard: number): Note {
  const tremble = () => alea.entre(-1, 1) + alea.entre(-1, 1)
  const contretemps = Math.abs(Math.round(n.t * 4)) % 2 === 1 ? balancement / 4 : 0
  const t = n.t + contretemps + ((retard + tremble() * 3.5) * tempo) / 60000
  return { ...n, t: Math.max(0, t), v: Math.max(0.03, Math.min(1, n.v * (1 + tremble() * 0.07))) }
}
