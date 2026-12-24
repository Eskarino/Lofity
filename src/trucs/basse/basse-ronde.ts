import { definirInstrument, type Note } from '@/kit'

const JEUX = [[0, 1.75, 2.5], [0, 2.5], [0, 0.75, 2.5], [0, 2.75, 3.5]]

export default definirInstrument({
  id: 'basse-ronde',
  nom: 'Basse ronde',
  role: 'basse',
  frequence: 1,
  niveau: 0.65,
  retard: 4,

  creer: (alea) => ({ jeu: alea.choisir(JEUX) }),

  jouer(m, moi, alea) {
    if (m.accords.length > 1 || m.energie < 0.5) return m.accords.map((a): Note => ({ t: a.t, d: a.d * 0.8, h: a.fondamentale, v: 0.75 }))
    const { fondamentale: h } = m.accords[0]!
    return moi.jeu.map((t, i): Note => ({ t, d: ((moi.jeu[i + 1] ?? 4) - t) * 0.8, h: i && alea.chance(0.25) ? h + 12 : h, v: i ? 0.6 : 0.8 }))
  },

  sonner(son, { h, v }) {
    const freq = son.freq(h)
    son.onde({ freq, niveau: v * 0.5, attaque: 0.015, relache: 0.1 })
    son.onde({ type: 'triangle', freq: freq * 2, niveau: v * 0.16, attaque: 0.01, declin: 0.6, relache: 0.08, filtre: { freq: 700 } })
  },
})
