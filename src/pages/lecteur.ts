import './style.css'
import { composer } from '@/moteur/composer'
import { chargerBibliotheque } from '@/moteur/registre'
import type { TypeSection } from '@/moteur/types'
import { Lecteur } from '@/son/lecteur'
import { REGLAGES, type Reglages } from '@/son/studio'
import { bouton, boutonsRoles, curseurs, el, montrerErreurs } from './commandes'
import { Chambre } from './chambre'

const params = new URLSearchParams(location.search)
const biblio = await chargerBibliotheque()
montrerErreurs(biblio.erreurs)
const lecteur = new Lecteur(biblio)
const DANS_ADRESSE: (keyof Reglages)[] = ['lumiere', 'energie', 'pluie']
for (const cle of DANS_ADRESSE) { const v = params.get(cle); if (v !== null && Number(v) >= 0 && Number(v) <= 1) lecteur.regler({ [cle]: Number(v) }) }

const auHasard = () => 1 + Math.floor(Math.random() * 99999)
let graine = Number(params.get('graine')) || auHasard()

const SECTIONS: Record<TypeSection, string> = { intro: 'Intro', couplet: 'Couplet', refrain: 'Refrain', pause: 'Pause', fin: 'Fin' }
const canvas = el('canvas', { className: 'chambre' }), chambre = new Chambre(canvas, lecteur)
canvas.setAttribute('aria-hidden', 'true')
const titre = el('h1'), detail = el('p', { className: 'detail' }), suivi = el('p', { className: 'suivi' }), barre = el('div', { className: 'avance' }), joueurs = el('p', { className: 'detail' })
const lire = bouton('▶ Écouter', basculer, 'principal')
const champ = el('input', { type: 'text', inputMode: 'numeric', className: 'graine', ariaLabel: 'Graine', maxLength: 6 })
champ.onchange = () => { const g = Number(champ.value); if (Number.isInteger(g) && g > 0) changer(g); else champ.value = String(graine) }
const copier = bouton('Copier le lien', async () => {
  try { await navigator.clipboard.writeText(location.href); copier.textContent = 'Copié !' } catch { copier.textContent = 'Copie l’adresse de la page' }
  setTimeout(() => { copier.textContent = 'Copier le lien' }, 1500)
})

document.querySelector('#appli')!.append(
  canvas,
  el('div', { className: 'pupitre' },
    titre, detail, el('div', { className: 'rail' }, barre), suivi,
    el('div', { className: 'rang' }, lire, bouton('Suivant', suivant), bouton('Au hasard', () => changer(auHasard()))),
    el('div', { className: 'curseurs' }, ...curseurs(lecteur, noter)),
    el('div', { className: 'rang' }, ...boutonsRoles(lecteur).boutons),
    joueurs,
    el('div', { className: 'rang' }, el('label', {}, 'Graine ', champ), copier, el('a', { href: 'catalogue.html', textContent: 'Catalogue' }))),
)

let commence = false
function basculer() {
  if (!commence) { commence = true; lecteur.jouer(graine) }
  else if (lecteur.enLecture) void lecteur.pause()
  else void lecteur.reprendre()
}
function changer(g: number) { graine = g; if (commence) lecteur.jouer(g); else decrire() }
function suivant() { if (commence) lecteur.passer(); else { commence = true; lecteur.jouer(graine) } }
lecteur.surMorceau = (m) => { graine = m.graine; decrire() }

function noter() {
  const p = new URLSearchParams({ graine: String(graine) })
  for (const cle of DANS_ADRESSE) if (lecteur.reglages[cle] !== REGLAGES[cle]) p.set(cle, String(lecteur.reglages[cle]))
  history.replaceState(null, '', `?${p}`)
}
function decrire() {
  const m = lecteur.morceau?.graine === graine ? lecteur.morceau : composer(graine, biblio)
  titre.textContent = m.titre
  document.title = `${m.titre} · Lofity`
  detail.textContent = `${m.tempo} bpm · en ${m.tonalite} · ${m.grilles.map((g) => g.nom).join(', ')}`
  joueurs.textContent = [...m.pistes, ...m.textures.filter((t) => !t.truc.suit)].map((p) => p.truc.nom).join(' · ')
  champ.value = String(graine)
  noter()
}
decrire()

addEventListener('keydown', (e) => {
  if (e.target !== document.body) return
  if (e.code === 'Space') { e.preventDefault(); basculer() }
  if (e.code === 'ArrowRight') suivant()
})

function image() {
  const p = lecteur.position()
  const texte = lecteur.enLecture ? '⏸ Pause' : '▶ Écouter'
  if (lire.textContent !== texte) lire.textContent = texte
  if (p) {
    barre.style.width = `${p.avancement * 100}%`
    const a = p.mesure.accords.findLast((x) => x.t <= p.t) ?? p.mesure.accords[0]!, t = `${SECTIONS[p.mesure.section]} · ${a.nom}`
    if (suivi.textContent !== t) suivi.textContent = t
  } else suivi.textContent = 'Appuie sur Écouter'
  chambre.dessiner()
  requestAnimationFrame(image)
}
image()
if (import.meta.env.DEV) Object.assign(window, { lecteur })
