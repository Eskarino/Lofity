import { coup, definirInstrument, frapper, type Note } from '@/kit'

const GROSSES = [[0, 2.5], [0, 1.75, 2.5], [0, 0.75, 2.5], [0, 2.25, 2.75], [0, 1.5, 2.5, 3.75]]

export default definirInstrument({
  id: 'tete-qui-dodeline',
  nom: 'Tête qui dodeline',
  role: 'batterie',
  frequence: 1.3,
  retard: 14,

  creer: (alea) => ({ a: alea.choisir(GROSSES), b: alea.choisir(GROSSES), grave: alea.entre(0.88, 1.08), serre: alea.chance(0.3) }),

  jouer(m, moi, alea) {
    const notes: Note[] = [], derniere = m.rang === m.sur - 1
    for (const t of m.rang % 2 ? moi.b : moi.a) if (!derniere || t < 2) notes.push(coup('grosse', t, t ? 0.7 : 0.85))
    notes.push(coup('claire', 1, 0.7), coup('claire', 3, 0.75))
    // Coups fantômes, à peine frôlés
    for (const t of [1.75, 2.25, 3.75]) if (alea.chance(0.18)) notes.push(coup('claire', t, 0.16))
    for (let t = 0; t < 4; t += 0.5) if (!alea.chance(0.06)) notes.push(coup('charleston', t, t % 1 ? 0.45 : 0.75))
    if (moi.serre && m.energie > 0.8) for (const t of [0.75, 2.75]) notes.push(coup('charleston', t, 0.35))
    if (derniere) notes.push(coup('ouverte', 3.5, 0.6))
    return notes
  },
  sonner: (son, note, moi) => frapper(son, note, moi.grave),
})
