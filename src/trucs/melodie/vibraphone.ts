import { chanter, definirInstrument, inventerChant } from '@/kit'

export default definirInstrument({
  id: 'vibraphone',
  nom: 'Vibraphone',
  role: 'melodie',
  frequence: 1,
  retard: 10,

  creer: (alea) => inventerChant(alea, 76),
  jouer: chanter,

  sonner(son, { h, v }) {
    const freq = son.freq(h)
    son.onde({ freq, niveau: v * 0.32, attaque: 0.003, declin: 0.9, relache: 0.7 })
    son.onde({ freq: freq * 4, niveau: v * 0.06, attaque: 0.002, declin: 0.15, relache: 0.2 })
    son.onde({ freq: freq * 1.004, niveau: v * 0.12, attaque: 0.003, declin: 1.1, relache: 0.7 })
  },
})
