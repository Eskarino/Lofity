import { ROLES, type Role } from '@/moteur/types'
import type { Lecteur } from '@/son/lecteur'
import type { Reglages } from '@/son/studio'

type Enfant = Node | string
export function el<K extends keyof HTMLElementTagNameMap>(nom: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...enfants: Enfant[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(nom), props)
  e.append(...enfants)
  return e
}
export const bouton = (texte: string, agir: () => void, className = '') => el('button', { type: 'button', textContent: texte, onclick: agir, className })

export const NOMS_ROLES: Record<Role, string> = { accords: 'Accords', basse: 'Basse', batterie: 'Batterie', melodie: 'Mélodie', texture: 'Grain' }

/** Un bouton par rôle, pour le faire taire. */
export function boutonsRoles(lecteur: Lecteur) {
  const boutons = Object.fromEntries(ROLES.map((r) => {
    const b = bouton(NOMS_ROLES[r], () => { lecteur.couper(r, !lecteur.muets.has(r)); b.setAttribute('aria-pressed', String(!lecteur.muets.has(r))) })
    b.setAttribute('aria-pressed', String(!lecteur.muets.has(r)))
    return [r, b]
  })) as Record<Role, HTMLButtonElement>
  return { boutons: ROLES.map((r) => boutons[r]), couper(r: Role, muet: boolean) { lecteur.couper(r, muet); boutons[r].setAttribute('aria-pressed', String(!muet)) } }
}

const CURSEURS: [keyof Reglages, string][] = [['volume', 'Volume'], ['lumiere', 'Clarté'], ['energie', 'Énergie'], ['pluie', 'Pluie']]
export function curseurs(lecteur: Lecteur, apres: () => void = () => {}) {
  return CURSEURS.map(([cle, nom]) => {
    const c = el('input', { type: 'range', min: '0', max: '1', step: '0.01', value: String(lecteur.reglages[cle]) })
    c.oninput = () => lecteur.regler({ [cle]: Number(c.value) })
    c.onchange = apres
    return el('label', { className: 'curseur' }, el('span', { textContent: nom }), c)
  })
}

export function montrerErreurs(erreurs: string[]) { if (erreurs.length) document.body.append(el('pre', { className: 'erreurs', textContent: erreurs.join('\n') })) }
