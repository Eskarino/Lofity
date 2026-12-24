/** Hasard reproductible : même graine, mêmes tirages. Ne jamais utiliser Math.random() dans la composition. */

export function hacher(...parts: (string | number)[]): number {
  let h = 0x811c9dc5
  for (const c of parts.join('|')) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193)
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

export class Alea {
  private a: number
  constructor(...graine: (string | number)[]) {
    this.a = hacher(...graine)
  }
  /** Nombre dans [0, 1[ */
  suivant(): number {
    this.a = (this.a + 0x6d2b79f5) | 0
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  entre(min: number, max: number): number {
    return min + this.suivant() * (max - min)
  }
  entier(min: number, max: number): number {
    return Math.floor(this.entre(min, max + 1))
  }
  chance(p: number): boolean {
    return this.suivant() < p
  }
  choisir<T>(liste: readonly T[]): T {
    return liste[Math.floor(this.suivant() * liste.length)]!
  }
  /** Tire une clé selon son poids : { manger: 3, dormir: 1 } */
  selonPoids(poids: Record<string, number>): string {
    const cles = Object.entries(poids)
    let r = this.suivant() * cles.reduce((s, [, p]) => s + p, 0)
    for (const [cle, p] of cles) if ((r -= p) < 0) return cle
    return cles[cles.length - 1]![0]
  }
}
