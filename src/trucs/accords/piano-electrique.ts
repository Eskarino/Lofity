import { definirInstrument, plaquer } from '@/kit'

/** [début, durée] de chaque accord plaqué dans la mesure */
const JEUX: [number, number][][] = [[[0, 3.6]], [[0, 1.4], [1.5, 2.3]], [[0, 2.4], [2.5, 1.4]], [[0, 1.6], [2, 0.6], [2.75, 1.2]], [[0.5, 1.3], [2.5, 1.4]]]

export default definirInstrument({
  id: 'piano-electrique',
  nom: 'Piano électrique',
  role: 'accords',
  frequence: 1.4,

  creer: (alea) => ({ couplet: alea.choisir(JEUX), refrain: alea.choisir(JEUX), timbre: alea.entre(0.7, 1.2) }),

  jouer(m, moi, alea) {
    // Calme : l'accord tenu. Sinon le motif, avec de temps en temps une petite relance.
    const deux = m.accords.map((a): [number, number] => [a.t, a.d * 0.92])
    const jeu = m.energie < 0.5 || m.accords.length > 1 ? deux : m.section === 'refrain' ? moi.refrain : moi.couplet
    const notes = jeu.flatMap(([t, d]) => plaquer(m, t, d, alea.entre(0.55, 0.75), m.energie < 0.5 ? 0.06 : 0.02))
    if (m.energie > 0.5 && alea.chance(0.2)) notes.push(...plaquer(m, 3.5, 0.4, 0.4).slice(1))
    return notes
  },

  sonner(son, { h, v }, moi) {
    const freq = son.freq(h)
    son.cloche({ freq, ratio: 1, eclat: v * moi.timbre, eteint: 0.35, niveau: v * 0.24, attaque: 0.006, declin: 1.6, relache: 0.35 })
    // Le petit « ding » du marteau
    son.cloche({ freq, ratio: 14, eclat: v * 0.04, eteint: 0.06, niveau: v * 0.05, declin: 0.12, relache: 0.1 })
    son.onde({ freq: freq * 1.003, niveau: v * 0.1, attaque: 0.02, declin: 1.2, relache: 0.4 })
  },
})
