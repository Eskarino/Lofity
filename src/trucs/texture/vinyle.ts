import { definirTexture } from '@/kit'

export default definirTexture({
  id: 'vinyle',
  nom: 'Craquements de vinyle',
  role: 'texture',
  frequence: 0.85,
  duree: 14,

  creer: (alea) => ({ usure: alea.entre(4, 14) }),

  remplir(canal, taux, alea, moi) {
    // Un souffle grave, et des poussières de toutes tailles
    let grave = 0
    for (let i = 0; i < canal.length; i++) canal[i] = (grave += (alea.entre(-1, 1) - grave) * 0.04) * 0.035
    for (let n = (canal.length / taux) * moi.usure; n > 0; n--) {
      const debut = alea.entier(0, canal.length - 200), force = 0.012 + 0.055 * alea.suivant() ** 5, long = alea.entre(4, 30)
      for (let i = 0; i < 150; i++) canal[debut + i]! += force * alea.entre(-1, 1) * Math.exp(-i / long)
    }
  },
})
