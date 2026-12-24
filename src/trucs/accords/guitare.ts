import { accordA, definirInstrument, type Note } from '@/kit'

/** Ordre des cordes, en croches : -1 = silence */
const ARPEGES = [[0, 2, 1, 3, 2, 1, 3, 1], [0, 1, 2, 3, -1, 2, 1, -1], [0, -1, 2, 3, 1, -1, 3, 2], [0, 2, 3, -1, 1, 2, 3, -1]]

export default definirInstrument({
  id: 'guitare',
  nom: 'Guitare nylon',
  role: 'accords',
  frequence: 0.8,
  niveau: 1.7,

  creer: (alea) => ({ arpege: alea.choisir(ARPEGES) }),

  jouer(m, moi, alea) {
    const notes: Note[] = []
    moi.arpege.forEach((corde, i) => {
      if (corde < 0 || (m.energie < 0.5 && i % 2)) return
      const t = i / 2, { notes: n } = accordA(m, t)
      notes.push({ t, d: 1.8, h: n[corde % n.length]!, v: (i % 4 ? 0.5 : 0.7) * alea.entre(0.85, 1.1) })
    })
    return notes
  },

  sonner(son, { h, v }) { son.corde({ h, eclat: 0.3, niveau: v * 0.55, attaque: 0.002, relache: 0.4 }) },
})
