import { definirInstrument, plaquer } from '@/kit'

export default definirInstrument({
  id: 'piano-feutre',
  nom: 'Piano feutré',
  role: 'accords',
  frequence: 0.9,
  niveau: 1.35,
  retard: 6,

  creer: (alea) => ({ rebond: alea.choisir([1.5, 2, 2.5]), aigu: alea.chance(0.5) }),

  jouer(m, moi, alea) {
    // Main gauche tenue, main droite qui rebondit un peu plus loin
    return m.accords.flatMap((a) => {
      const notes = plaquer(m, a.t, a.d * 0.95, 0.6, 0.035)
      if (m.energie < 0.5 || a.d < 4) return notes
      notes.push(...plaquer(m, moi.rebond, 1.2, 0.42).slice(-2))
      if (moi.aigu && alea.chance(0.4)) notes.push({ t: 3.5, d: 0.8, h: a.notes.at(-1)! + 12, v: 0.3 })
      return notes
    })
  },

  sonner(son, { h, v }) {
    const freq = son.freq(h)
    // Plus une harmonique est haute, plus elle s'éteint vite. Une vraie corde est aussi très légèrement fausse.
    for (const [n, niveau] of [[1, 0.2], [2, 0.09], [3, 0.04], [4, 0.018], [5, 0.01]] as const)
      son.onde({ freq: freq * n * (1 + 0.0004 * n * n), niveau: niveau * v, attaque: 0.008, declin: 1.5 / n, relache: 0.3 })
    son.bruit({ filtre: { freq: 500 }, niveau: v * 0.05, attaque: 0.002, tenue: 0.01, relache: 0.05 })
  },
})
