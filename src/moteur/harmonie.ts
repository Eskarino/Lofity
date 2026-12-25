import { TYPES_ACCORD, type Accord, type TypeAccord } from './types'

const NOMS = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si']
const PENTATONIQUE = [0, 2, 4, 7, 9]
const mod = (n: number) => ((n % 12) + 12) % 12

export const nomNote = (n: number) => NOMS[mod(n)]!

/** Place les notes au milieu du clavier, en bougeant le moins possible depuis l'accord d'avant. */
export function disposer(classes: number[], avant?: number[]): number[] {
  const choix = classes.map((c) => { const l: number[] = []; for (let h = 53; h <= 74; h++) if (mod(h) === c) l.push(h); return l })
  let mieux: number[] = [], min = Infinity
  const essayer = (i: number, notes: number[]) => {
    if (i < choix.length) { for (const h of choix[i]!) essayer(i + 1, [...notes, h]); return }
    const n = [...notes].sort((a, b) => a - b)
    let note = Math.max(0, n.at(-1)! - n[0]! - 15) * 3 + Math.abs(n.reduce((s, h) => s + h, 0) / n.length - 63) * 0.7
    // Deux notes collées : beau à l'intérieur de l'accord, dur en bas ou tout en haut.
    n.forEach((h, k) => { if (k && h - n[k - 1]! === 1) note += k === 1 || k === n.length - 1 ? 6 : 2 })
    // Le même frottement étalé sur une octave est toujours dur.
    for (const h of n) if (n.includes(h + 13)) note += 8
    if (avant) for (const h of n) note += Math.min(...avant.map((a) => Math.abs(a - h)))
    if (note < min) { min = note; mieux = n }
  }
  essayer(0, [])
  return mieux
}

export function construireAccord(tonique: number, [degre, type]: readonly [number, TypeAccord], t: number, d: number, avant?: number[]): Accord {
  const intervalles = TYPES_ACCORD[type], base = mod(tonique + degre)
  const classes = intervalles.map((i) => mod(base + i))
  // La basse joue la fondamentale : le clavier peut s'en passer dès que l'accord est assez riche.
  const aPlaquer = [...new Set(classes.length > 4 ? classes.slice(1) : classes)]
  // Un demi-ton au-dessus d'une note de l'accord, ça grince, même pour une autre note de l'accord ; juste en dessous aussi,
  // sauf si elle en fait partie. La mélodie s'en passe.
  const penta = PENTATONIQUE.map((p) => mod(tonique + p)).filter((p) => !classes.includes(mod(p + 1)))
  const gamme = [...new Set([...penta, ...classes])].filter((c) => !classes.includes(mod(c - 1)))
  return {
    t, d, nom: nomNote(base) + type, classes, notes: disposer(aPlaquer, avant),
    fondamentale: 31 + mod(base - 31), // entre sol 0 et fa dièse 1
    gamme: gamme.sort((a, b) => a - b),
  }
}
