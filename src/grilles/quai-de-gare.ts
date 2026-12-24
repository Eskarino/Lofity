import { definirGrille } from '@/kit'

export default definirGrille({
  id: 'quai-de-gare',
  nom: 'Quai de gare',
  frequence: 1,
  mesures: [[[5, 'maj9']], [[4, '7b9']], [[9, 'm9']], [[7, 'm9'], [0, '13']]],
  repos: [9, 'm9'],
})
