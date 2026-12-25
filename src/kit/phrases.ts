import type { Alea } from '@/moteur/hasard'
import type { Accord, Mesure, Note } from '@/moteur/types'

/** L'accord qui sonne à cet instant de la mesure. */
export const accordA = (m: Mesure, t: number): Accord => m.accords.findLast((a) => a.t <= t + 0.001) ?? m.accords[0]!

/** Plaque l'accord du moment, les notes s'égrenant très légèrement de bas en haut. */
export function plaquer(m: Mesure, t: number, d: number, v: number, egrene = 0.02): Note[] {
  return accordA(m, t).notes.map((h, i, l) => ({ t: t + i * egrene, d, h, v: v * (i === l.length - 1 ? 1 : 0.8) }))
}

/** Une petite phrase de deux mesures. `pas` : marches montées ou descendues dans la gamme depuis la note d'avant. */
export type Phrase = { t: number; d: number; pas: number; v: number }[]
export interface Chant { centre: number; phrases: Phrase[]; ordre: number[] }

const RYTHMES = [
  [0, 0.75, 1.5, 2, 3], [0.5, 1, 1.5, 2.5, 4], [0, 1.5, 2, 3.5, 4], [1, 1.5, 2, 3, 3.5], [0, 0.5, 1, 2.5, 4, 4.5],
  [0.5, 1.25, 2, 3.5], [0, 2, 2.5, 3, 4.5], [1.5, 2, 2.75, 3.5, 4],
]

/** Invente trois phrases, et l'ordre dans lequel elles reviennent : c'est la répétition qui fait la mélodie. */
export function inventerChant(alea: Alea, centre: number): Chant {
  const phrases = Array.from({ length: 3 }, (): Phrase => {
    const ts = alea.choisir(RYTHMES)
    let position = 0
    return ts.map((t, i) => {
      // Des petits pas, et l'envie de revenir vers le centre.
      let pas = i ? alea.choisir([-2, -1, -1, 1, 1, 2, 3]) : alea.entier(-1, 2)
      if (Math.abs(position + pas) > 4) pas = -pas
      position += pas
      return { t, d: i < ts.length - 1 ? ts[i + 1]! - t : alea.entre(1.5, 2.5), pas, v: alea.entre(0.55, 0.85) }
    })
  })
  return { centre, phrases, ordre: alea.choisir([[0, 0, 1, -1], [0, 1, 0, 2], [0, -1, 1, 2], [0, 1, 0, -1]]) }
}

const plusProche = (h: number, classes: number[]) => {
  for (let e = 0; e < 12; e++) for (const s of [-e, e]) if (classes.includes((((h + s) % 12) + 12) % 12)) return h + s
  return h
}
const jure = (h: number, a: Accord) => !a.gamme.includes(((h % 12) + 12) % 12)
/** Avance de quelques marches dans la gamme. */
function marcher(h: number, pas: number, gamme: number[]) {
  for (let reste = Math.abs(pas); reste > 0; ) { h += Math.sign(pas); if (gamme.includes(((h % 12) + 12) % 12)) reste-- }
  return h
}

/** Chante la mesure : phrase entière quand l'énergie est là, sinon seulement une réponse de temps en temps. */
export function chanter(m: Mesure, c: Chant, alea: Alea): Note[] {
  const paire = m.rang >> 1, debut = (m.rang % 2) * 4
  const n = c.ordre[paire % c.ordre.length]!
  if (n < 0 || (m.energie < 0.8 && paire % 2 === 0)) return []
  const notes: Note[] = []
  let h = plusProche(c.centre, m.accords[0]!.gamme)
  for (const p of c.phrases[n]!) {
    const ici = p.t >= debut && p.t < debut + 4, accord = accordA(m, ici ? p.t - debut : 0)
    h = marcher(h, p.pas, accord.gamme)
    if (!ici) continue
    // Sur les appuis et les notes tenues, on se pose sur une note de l'accord.
    if (p.d >= 1 || p.t % 2 === 0) h = plusProche(h, accord.classes.filter((c) => accord.gamme.includes(c)))
    if (alea.chance(0.08)) continue
    const t = p.t - debut
    let d = Math.min(p.d, 4.5 - t) * 0.95
    // Si la note jure avec l'accord qui arrive, on la lâche au changement.
    const change = m.accords.find((a) => a.t > t && a.t < t + d && jure(h, a))?.t ?? (t + d > 4 && jure(h, m.ensuite) ? 4 : undefined)
    if (change !== undefined) d = change - t
    notes.push({ t, d, h, v: p.v * (0.75 + m.energie * 0.25) })
  }
  return notes
}
