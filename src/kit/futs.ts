import type { Note } from '@/moteur/types'
import type { Atelier } from '@/son/atelier'

/** Des fûts prêts à l'emploi, que chaque batterie règle à sa façon. */
export const FUTS: Record<string, (son: Atelier, v: number, grave: number) => void> = {
  grosse(son, v, grave) {
    son.onde({ freq: 46 * grave, depuis: 125 * grave, glisse: 0.07, niveau: v * 0.85, attaque: 0.002, tenue: 0.09, relache: 0.28 })
    son.bruit({ filtre: { freq: 900 }, niveau: v * 0.12, attaque: 0.001, tenue: 0.004, relache: 0.02 })
  },
  claire(son, v, grave) {
    son.onde({ type: 'triangle', freq: 175 * grave, depuis: 240 * grave, glisse: 0.04, niveau: v * 0.3, attaque: 0.001, tenue: 0.03, relache: 0.12 })
    son.bruit({ filtre: { type: 'bandpass', freq: 1900 * grave, q: 0.5 }, niveau: v * 0.55, attaque: 0.001, tenue: 0.03, relache: 0.2 })
  },
  baguette(son, v, grave) {
    son.onde({ type: 'triangle', freq: 820 * grave, niveau: v * 0.25, attaque: 0.001, tenue: 0.008, relache: 0.05 })
    son.bruit({ filtre: { type: 'bandpass', freq: 2600, q: 1.5 }, niveau: v * 0.4, attaque: 0.001, tenue: 0.006, relache: 0.04 })
  },
  charleston(son, v) { son.bruit({ filtre: { type: 'highpass', freq: 6500 }, niveau: v * 0.22, attaque: 0.001, tenue: 0.012, relache: 0.05 }) },
  ouverte(son, v) { son.bruit({ filtre: { type: 'highpass', freq: 6000 }, niveau: v * 0.18, attaque: 0.002, tenue: 0.08, relache: 0.25 }) },
  oeuf(son, v) { son.bruit({ filtre: { type: 'bandpass', freq: 5200, q: 0.9 }, niveau: v * 0.25, attaque: 0.02, tenue: 0.025, relache: 0.06 }) },
}
export const frapper = (son: Atelier, n: Note, grave = 1) => FUTS[n.voix ?? '']?.(son, n.v, grave)
/** Un coup. La grosse caisse fait s'effacer les accords un instant. */
export const coup = (voix: string, t: number, v: number): Note => ({ t, d: 0.25, h: 0, v, voix, ...(voix === 'grosse' ? { pompe: 0.4 } : {}) })
