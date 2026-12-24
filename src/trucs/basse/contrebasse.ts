import { definirInstrument, type Note } from '@/kit'

export default definirInstrument({
  id: 'contrebasse',
  nom: 'Contrebasse',
  role: 'basse',
  frequence: 1,
  retard: 8,

  creer: (alea) => ({ appui: alea.choisir([2, 2.5, 1.5]), marche: alea.entre(0.25, 0.6) }),

  jouer(m, moi, alea) {
    const notes: Note[] = []
    for (const a of m.accords) {
      notes.push({ t: a.t, d: Math.min(a.d, moi.appui) * 0.85, h: a.fondamentale, v: 0.8 })
      if (a.d < 4 || m.energie < 0.5) continue
      const quinte = [7, 6, 8].find((i) => a.classes.includes((a.fondamentale + i) % 12)) ?? 12
      notes.push({ t: moi.appui, d: 0.9, h: a.fondamentale + (alea.chance(0.6) ? quinte : 12), v: 0.6 })
    }
    // Une note de passage qui mène à l'accord d'après
    if (m.energie > 0.5 && alea.chance(moi.marche)) notes.push({ t: 3.5, d: 0.42, h: m.ensuite.fondamentale + (alea.chance(0.5) ? 1 : -1) * alea.choisir([1, 2]), v: 0.55 })
    return notes
  },

  sonner(son, { h, v }) {
    const freq = son.freq(h)
    son.corde({ h, eclat: 0.1, niveau: v * 0.5, relache: 0.12 })
    son.onde({ freq, niveau: v * 0.42, attaque: 0.012, declin: 0.9, relache: 0.12 })
    // Une octave au-dessus : c'est elle qu'on entend sur un petit haut-parleur de téléphone.
    son.onde({ type: 'triangle', freq: freq * 2, niveau: v * 0.13, attaque: 0.01, declin: 0.4, relache: 0.1 })
  },
})
