import './style.css'
import { chargerBibliotheque } from '@/moteur/registre'
import { ROLES, type Role } from '@/moteur/types'
import { Lecteur } from '@/son/lecteur'
import { bouton, boutonsRoles, curseurs, el, montrerErreurs, NOMS_ROLES } from './commandes'

const params = new URLSearchParams(location.search)
const biblio = await chargerBibliotheque()
montrerErreurs(biblio.erreurs)
const lecteur = new Lecteur(biblio)

interface Choix { id: string; nom: string; genre: Role | 'grille' }
const choix: Choix[] = [...ROLES.flatMap((r) => biblio.trucs.filter((t) => t.role === r).map((t) => ({ id: t.id, nom: t.nom, genre: r }))), ...biblio.grilles.map((g) => ({ id: g.id, nom: g.nom, genre: 'grille' as const }))]
let actuel = choix.find((c) => c.id === params.get('truc')) ?? choix[0]!
let graine = 1, seul = true
const roles = boutonsRoles(lecteur)
const titre = el('h1'), suivi = el('p', { className: 'suivi' }), liste = el('nav', { className: 'liste' })

function regler() {
  // Seul, une grille s'écoute avec ses accords et sa basse.
  const garde: Role[] = actuel.genre === 'grille' ? ['accords', 'basse'] : [actuel.genre]
  for (const r of ROLES) roles.couper(r, seul && !garde.includes(r))
  if (actuel.id === 'pluie') { lecteur.regler({ pluie: 0.8 }) }
}
function ecouter() {
  regler()
  lecteur.jouer(graine, { impose: { [actuel.genre]: actuel.id }, section: 'refrain' })
}
function choisir(c: Choix, jouer = true) {
  actuel = c
  history.replaceState(null, '', `?truc=${c.id}`)
  titre.textContent = c.nom
  lister()
  if (jouer) ecouter()
}
function lister() {
  liste.replaceChildren(el('a', { href: 'index.html', textContent: '← Écouter Lofity' }), ...[...ROLES, 'grille' as const].flatMap((g) => [
    el('h2', { textContent: g === 'grille' ? 'Suites d’accords' : NOMS_ROLES[g] }),
    el('div', { className: 'rang' }, ...choix.filter((c) => c.genre === g).map((c) => { const b = bouton(c.nom, () => choisir(c)); b.setAttribute('aria-pressed', String(c === actuel)); return b })),
  ]))
}
const avec = bouton('Avec les autres', () => { seul = !seul; avec.setAttribute('aria-pressed', String(!seul)); regler() })
avec.setAttribute('aria-pressed', 'false')
const lire = bouton('▶ Écouter', () => { if (!lecteur.morceau) ecouter(); else if (lecteur.enLecture) void lecteur.pause(); else void lecteur.reprendre() }, 'principal')

document.querySelector('#appli')!.append(liste, el('div', { className: 'pupitre' }, titre, suivi,
  el('div', { className: 'rang' }, lire, bouton('Un autre exemplaire', () => { graine++; ecouter() }), avec),
  el('div', { className: 'curseurs' }, ...curseurs(lecteur)), el('div', { className: 'rang' }, ...roles.boutons)))
choisir(actuel, false)
regler()
setInterval(() => {
  lire.textContent = lecteur.enLecture ? '⏸ Pause' : '▶ Écouter'
  const p = lecteur.position()
  suivi.textContent = p ? `Graine ${lecteur.morceau!.graine} · ${lecteur.morceau!.tempo} bpm · ${(p.mesure.accords.findLast((x) => x.t <= p.t) ?? p.mesure.accords[0]!).nom}` : 'Appuie sur Écouter'
}, 100)
if (import.meta.env.DEV) Object.assign(window, { lecteur })
