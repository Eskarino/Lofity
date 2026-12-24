import { definirTexture } from '@/kit'

export default definirTexture({
  id: 'souffle-de-cassette',
  nom: 'Souffle de cassette',
  role: 'texture',
  frequence: 0.6,
  duree: 8,

  remplir(canal, _taux, alea) {
    let doux = 0
    for (let i = 0; i < canal.length; i++) canal[i] = (doux += (alea.entre(-1, 1) - doux) * 0.4) * 0.011
  },
})
