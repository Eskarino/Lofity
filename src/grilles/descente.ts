import { definirGrille } from '@/kit'

export default definirGrille({
  id: 'descente',
  nom: 'Descente',
  frequence: 1,
  mesures: [[[5, 'maj7'], [4, 'm7']], [[2, 'm9'], [0, 'maj9']]],
  repos: [0, 'maj9'],
})
