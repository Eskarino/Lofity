import type { Bibliotheque } from './composer'
import { ROLES, TYPES_ACCORD, type DefGrille, type DefTruc } from './types'

/** Tous les fichiers de ces dossiers sont trouvés tout seuls. Un nom qui commence par « _ » est ignoré. */
const fichiersTrucs = import.meta.glob(['../trucs/**/*.ts', '!../trucs/**/_*.ts'], { import: 'default' })
const fichiersGrilles = import.meta.glob(['../grilles/*.ts', '!../grilles/_*.ts'], { import: 'default' })

/** Liste les erreurs d'un truc, en clair. */
export function verifierTruc(t: DefTruc | undefined): string[] {
  if (!t?.id) return ['le fichier doit finir par « export default definirInstrument({ id: ... }) »']
  const e: string[] = []
  if (!ROLES.includes(t.role)) e.push(`rôle inconnu « ${t.role} » (possibles : ${ROLES.join(', ')})`)
  else if (t.role === 'texture') { if (!t.remplir || !(t.duree > 0)) e.push('une texture doit avoir « duree » et « remplir »') }
  else if (!t.jouer || !t.sonner) e.push('un instrument doit avoir « jouer » et « sonner »')
  if (!(t.frequence >= 0)) e.push('« frequence » manque')
  return e
}
export function verifierGrille(g: DefGrille | undefined): string[] {
  if (!g?.id) return ['le fichier doit finir par « export default definirGrille({ id: ... }) »']
  const e: string[] = []
  if (!g.mesures?.length || g.mesures.some((m) => !m.length)) e.push('« mesures » est vide')
  for (const [, type] of [...(g.mesures ?? []).flat(), ...(g.repos ? [g.repos] : [])]) if (!(type in TYPES_ACCORD)) e.push(`accord inconnu « ${type} » (possibles : ${Object.keys(TYPES_ACCORD).join(', ')})`)
  if (!g.repos) e.push('« repos » manque')
  return e
}

/** Charge la bibliothèque. Un fichier cassé est écarté et signalé, sans empêcher la musique de jouer. */
export async function chargerBibliotheque(): Promise<Bibliotheque & { erreurs: string[] }> {
  const erreurs: string[] = []
  async function charger<T extends { id: string }>(fichiers: Record<string, () => Promise<unknown>>, verifier: (t: T) => string[]) {
    const liste: T[] = []
    // Tout est demandé en même temps, puis examiné dans l'ordre : l'attente ne grandit pas avec la bibliothèque.
    const lus = Object.entries(fichiers).sort(([a], [b]) => (a < b ? -1 : 1)).map(([fichier, lire]) => ({ fichier, lu: lire().then((t) => () => t as T, (err) => () => { throw err }) }))
    for (const { fichier, lu } of lus) {
      const court = fichier.replace('../', '')
      try {
        const t = (await lu)(), problemes = verifier(t)
        if (t?.id && liste.some((x) => x.id === t.id)) problemes.push(`l'id « ${t.id} » est déjà pris`)
        if (problemes.length) erreurs.push(...problemes.map((p) => `${court} : ${p}`))
        else liste.push(t)
      } catch (err) { erreurs.push(`${court} : ${err instanceof Error ? err.message : err}`) }
    }
    return liste
  }
  const [trucs, grilles] = await Promise.all([charger<DefTruc>(fichiersTrucs, verifierTruc), charger<DefGrille>(fichiersGrilles, verifierGrille)])
  for (const e of erreurs) console.error('[écarté]', e)
  return { trucs, grilles, erreurs }
}
