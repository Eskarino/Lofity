import { chanter, definirInstrument, inventerChant } from '@/kit'

export default definirInstrument({
  id: 'boite-a-musique',
  nom: 'Boîte à musique',
  role: 'melodie',
  frequence: 0.5,
  niveau: 1.6,

  creer: (alea) => inventerChant(alea, 81),
  jouer: chanter,

  sonner(son, { h, v }) {
    const freq = son.freq(h)
    son.cloche({ freq, ratio: 3.98, eclat: 0.25 * v, eteint: 0.12, niveau: v * 0.22, attaque: 0.002, declin: 0.55, relache: 0.6 })
  },
})
