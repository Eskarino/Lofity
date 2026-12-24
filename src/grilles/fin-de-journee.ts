import { definirGrille } from '@/kit'

export default definirGrille({
  id: 'fin-de-journee',
  nom: 'Fin de journée',
  frequence: 0.9,
  mesures: [[[0, 'maj9']], [[9, 'm9']], [[2, 'm9']], [[7, '13']]],
  repos: [0, '6/9'],
})
