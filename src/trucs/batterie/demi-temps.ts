import { coup, definirInstrument, frapper, type Note } from '@/kit'

export default definirInstrument({
  id: 'demi-temps',
  nom: 'Demi-temps',
  role: 'batterie',
  frequence: 0.8,
  retard: 18,

  creer: (alea) => ({ grosses: alea.choisir([[0, 1.5], [0, 0.75, 3.5], [0, 2.5], [0, 3.25]]), grave: alea.entre(0.85, 1), oeuf: alea.chance(0.7) }),

  jouer(m, moi, alea) {
    const notes: Note[] = moi.grosses.map((t) => coup('grosse', t, t ? 0.6 : 0.85))
    notes.push(coup(m.energie > 0.8 ? 'claire' : 'baguette', 2, 0.75))
    if (alea.chance(0.25)) notes.push(coup('baguette', 3.75, 0.3))
    if (moi.oeuf) for (let i = 0; i < 16; i++) notes.push(coup('oeuf', i / 4, [0.6, 0.2, 0.4, 0.25][i % 4]!))
    else for (let t = 0; t < 4; t++) notes.push(coup('charleston', t + 0.5, 0.6))
    return notes
  },
  sonner: (son, note, moi) => frapper(son, note, moi.grave),
})
