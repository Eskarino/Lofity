import { definirTexture } from '@/kit'

export default definirTexture({
  id: 'pluie',
  nom: 'Pluie',
  role: 'texture',
  frequence: 1,
  suit: 'pluie',
  duree: 13,

  remplir(canal, taux, alea) {
    // Un rideau lointain qui enfle et retombe, puis des gouttes sur le rebord
    let a = 0, b = 0
    for (let i = 0; i < canal.length; i++) {
      a += (alea.entre(-1, 1) - a) * 0.28
      b += (a - b) * 0.02
      canal[i] = (a - b) * (0.085 + 0.02 * Math.sin((i / taux) * 0.9))
    }
    for (let n = (canal.length / taux) * 22; n > 0; n--) {
      const debut = alea.entier(0, canal.length - 1400), freq = alea.entre(900, 3200), force = 0.008 + 0.05 * alea.suivant() ** 4
      for (let i = 0; i < 1300; i++) canal[debut + i]! += force * Math.sin((2 * Math.PI * freq * i) / taux * (1 + i / 6000)) * Math.exp(-i / 190) * Math.min(1, i / 20)
    }
  },
})
