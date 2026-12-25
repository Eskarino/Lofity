import { beforeAll, describe, expect, it } from 'vitest'
import { composer, graineSuivante, NB_GRAINES, type Bibliotheque } from '@/moteur/composer'
import { disposer } from '@/moteur/harmonie'
import { chargerBibliotheque, verifierGrille, verifierTruc } from '@/moteur/registre'
import type { DefGrille, DefTruc } from '@/moteur/types'

let biblio: Bibliotheque
beforeAll(async () => {
  const b = await chargerBibliotheque()
  expect(b.erreurs).toEqual([])
  biblio = b
})
const GRAINES = Array.from({ length: 60 }, (_, i) => i * 37 + 1)
const ecrit = (g: number, b = biblio) => composer(g, b)
const texte = (x: unknown) => JSON.stringify(x)

describe('graine', () => {
  it('redonne le même morceau, note pour note', () => {
    for (const g of GRAINES.slice(0, 10)) expect(texte(ecrit(g))).toBe(texte(ecrit(g)))
  })
  it('change le morceau quand elle change', () => expect(texte(ecrit(1).pistes)).not.toBe(texte(ecrit(2).pistes)))
  it('ajouter un instrument ne change que son rôle, et que les morceaux qu’il remporte', () => {
    const modele = biblio.trucs.find((t) => t.id === 'flute')!
    const plus = { ...biblio, trucs: [...biblio.trucs, { ...modele, id: 'nouveau' }] }
    let gagnes = 0
    for (const g of GRAINES) {
      const [a, b] = [ecrit(g), ecrit(g, plus)]
      a.pistes.forEach((p, i) => { if (b.pistes[i]!.truc.id === 'nouveau') gagnes++; else expect(texte(b.pistes[i])).toBe(texte(p)) })
      expect(texte(b.mesures)).toBe(texte(a.mesures))
    }
    expect(gagnes).toBeGreaterThan(5)
    expect(gagnes).toBeLessThan(40)
  })
  it('la file d’attente passe par toutes les graines avant d’en rejouer une', () => {
    const vues = new Set<number>()
    let g = 1
    for (let i = 0; i < NB_GRAINES; i++, g = graineSuivante(g)) vues.add(g)
    expect(vues.size).toBe(NB_GRAINES)
    expect(g).toBe(1)
  })
  it('une graine tapée à la main, même très grande, rejoint la file', () => {
    for (const g of [99999, 100000, 999999]) {
      expect(graineSuivante(g)).toBeGreaterThanOrEqual(1)
      expect(graineSuivante(g)).toBeLessThanOrEqual(NB_GRAINES)
    }
  })
})

describe('musique', () => {
  it('chaque morceau dure entre une et quatre minutes, et tout le monde y joue', () => {
    for (const g of GRAINES) {
      const m = ecrit(g)
      expect(m.duree).toBeGreaterThan(60)
      expect(m.duree).toBeLessThan(240)
      for (const p of m.pistes) expect(p.notes.flat().length, `${g} ${p.truc.id}`).toBeGreaterThan(20)
      expect(m.pistes.length).toBe(4)
    }
  })
  it('les accords restent au milieu du clavier et glissent de l’un à l’autre', () => {
    for (const g of GRAINES) {
      const accords = ecrit(g).mesures.flatMap((m) => m.accords)
      accords.forEach((a, i) => {
        expect(a.notes.length).toBeGreaterThanOrEqual(4)
        expect(Math.min(...a.notes)).toBeGreaterThanOrEqual(53)
        expect(Math.max(...a.notes)).toBeLessThanOrEqual(74)
        if (i) for (const h of a.notes) expect(Math.min(...accords[i - 1]!.notes.map((x) => Math.abs(x - h)))).toBeLessThanOrEqual(7)
      })
    }
    expect(disposer([0, 4, 7, 11])).toEqual([...disposer([0, 4, 7, 11])].sort((a, b) => a - b))
  })
  it('la mélodie ne sort jamais de la gamme de l’accord, ni de sa tessiture', () => {
    for (const g of GRAINES) {
      const m = ecrit(g), chant = m.pistes.find((p) => p.truc.role === 'melodie')!
      chant.notes.forEach((notes, i) => notes.forEach((n) => {
        const gammes = m.mesures[i]!.accords.flatMap((a) => a.gamme)
        expect(gammes).toContain(n.h % 12)
        expect(n.h).toBeGreaterThan(60)
        expect(n.h).toBeLessThan(97)
      }))
    }
  })
  it('les notes tiennent dans leur mesure', () => {
    for (const g of GRAINES) for (const p of ecrit(g).pistes) for (const n of p.notes.flat()) {
      expect(n.t).toBeGreaterThanOrEqual(0)
      expect(n.t).toBeLessThan(4.3)
      expect(n.d).toBeGreaterThan(0)
      expect(n.v).toBeGreaterThan(0)
      expect(n.v).toBeLessThanOrEqual(1)
    }
  })
  it('tous les trucs et toutes les grilles finissent par servir', () => {
    const vus = new Set<string>()
    for (let g = 1; g < 400; g++) { const m = ecrit(g); for (const x of [...m.pistes, ...m.textures]) vus.add(x.truc.id); for (const x of m.grilles) vus.add(x.id) }
    for (const x of [...biblio.trucs, ...biblio.grilles]) expect([...vus]).toContain(x.id)
  })
  it('on peut imposer un truc ou une grille', () => {
    const m = composer(3, biblio, { melodie: 'flute', grille: 'insomnie' })
    expect(m.pistes.find((p) => p.truc.role === 'melodie')!.truc.id).toBe('flute')
    expect(m.grilles.map((g) => g.id)).toEqual(['insomnie'])
  })
})

describe('erreurs', () => {
  it('sont expliquées', () => {
    expect(verifierTruc({ id: 'x', role: 'triangle' } as unknown as DefTruc).join()).toContain('rôle inconnu « triangle »')
    expect(verifierGrille({ id: 'x', mesures: [[[0, 'm42']]] } as unknown as DefGrille).join()).toContain('accord inconnu « m42 »')
  })
})

it('la mélodie ne tient jamais une note qui frotte contre un accord', () => {
  for (const g of GRAINES) {
    const m = ecrit(g), accords = m.mesures.flatMap((x, i) => x.accords.map((a) => ({ a, de: i * 4 + a.t, a_: i * 4 + a.t + a.d })))
    for (const a of accords) expect(a.a.gamme.length).toBeGreaterThanOrEqual(4)
    m.pistes.find((p) => p.truc.role === 'melodie')!.notes.forEach((l, i) => l.forEach((n) => {
      for (const { a, de, a_ } of accords) {
        const ensemble = Math.min(i * 4 + n.t + n.d, a_) - Math.max(i * 4 + n.t, de)
        if (ensemble > 0.3) expect(a.classes, `graine ${g}, mesure ${i}`).not.toContain((n.h + 11) % 12)
      }
    }))
  }
})
