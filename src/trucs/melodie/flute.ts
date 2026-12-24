import { chanter, definirInstrument, inventerChant } from '@/kit'

export default definirInstrument({
  id: 'flute',
  nom: 'Flûte',
  role: 'melodie',
  frequence: 0.7,
  niveau: 1.15,

  creer: (alea) => inventerChant(alea, 74),
  jouer: chanter,

  sonner(son, { h, v }) {
    const freq = son.freq(h), vibrato = { vitesse: 4.8, cents: 14 }
    son.onde({ freq, depuis: freq * 0.985, glisse: 0.07, niveau: v * 0.24, attaque: 0.06, relache: 0.18, vibrato })
    son.onde({ freq: freq * 2, niveau: v * 0.045, attaque: 0.08, relache: 0.12, vibrato })
    son.bruit({ filtre: { type: 'bandpass', freq: freq * 2, q: 1.2 }, niveau: v * 0.05, attaque: 0.03, relache: 0.1 })
  },
})
