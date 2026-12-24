import { Alea } from '@/moteur/hasard'
import type { Lecteur } from '@/son/lecteur'

const L = 180, H = 120
const CIELS = [['#141236', '#2b1d5c', '#6a2f7d'], ['#0c1636', '#16315f', '#2f6a86'], ['#1c1030', '#4a1f52', '#b04a62'], ['#0d1a2e', '#1f3a4d', '#4f7a72']]
const NEONS = ['#ffcf6e', '#ff5ce1', '#4de8ff', '#ffb95a', '#9dff9a']
const ROBES = [['#3a3448', '#5a5270'], ['#e09a4a', '#f4c07a'], ['#e8e4f0', '#b8b0c8'], ['#8a8aa8', '#b4b4cc']]

/** La chambre : chaque note de mélodie ou d'accord allume une fenêtre au loin, et le chat bat la mesure. */
export class Chambre {
  private c: CanvasRenderingContext2D
  private fenetres: { x: number; y: number; h: number; couleur: string }[] = []
  private tours: { x: number; l: number; h: number; proche: boolean }[] = []
  private ciel = CIELS[0]!
  private robe = ROBES[0]!
  private graine = -1

  constructor(canvas: HTMLCanvasElement, private lecteur: Lecteur) {
    canvas.width = L
    canvas.height = H
    this.c = canvas.getContext('2d')!
  }

  private decor(graine: number) {
    this.graine = graine
    const a = new Alea(graine, 'chambre')
    this.ciel = a.choisir(CIELS)
    this.robe = a.choisir(ROBES)
    this.tours = []
    for (const proche of [false, true]) for (let x = 14; x < 128; ) { const l = a.entier(9, 18); this.tours.push({ x, l, h: proche ? a.entier(14, 34) : a.entier(30, 52), proche }); x += l + a.entier(0, 3) }
    this.fenetres = []
    for (const t of this.tours) for (let y = 78 - t.h + 4; y < 76; y += 5) for (let x = t.x + 2; x < t.x + t.l - 2; x += 4)
      if (t.proche || !this.tours.some((q) => q.proche && x >= q.x - 1 && x < q.x + q.l && y >= 78 - q.h - 2)) this.fenetres.push({ x, y, h: a.entier(0, 11), couleur: a.choisir(NEONS) })
  }

  dessiner() {
    const { c, lecteur } = this, r = (x: number, y: number, l: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), l, h) }
    const graine = lecteur.morceau?.graine ?? 0
    if (graine !== this.graine) this.decor(graine)
    const t = lecteur.temps, pos = lecteur.position(), joue = !!lecteur.enLecture
    // Force de la dernière note de chaque sorte, qui s'éteint doucement
    const force = (garde: (n: (typeof lecteur.notes)[number]) => boolean, duree: number) =>
      lecteur.notes.reduce((f, n) => (n.quand <= t && t - n.quand < duree && !lecteur.muets.has(n.role) && garde(n) ? Math.max(f, (1 - (t - n.quand) / duree) * n.v) : f), 0)

    // Mur, puis la nuit derrière la fenêtre
    r(0, 0, L, H, '#231a3a')
    for (let y = 0; y < H; y += 12) r(0, y, L, 1, '#271e41')
    const bandes = 14
    for (let i = 0; i < bandes; i++) r(12, 10 + i * 5, 118, 5, melange(this.ciel, i / (bandes - 1)))
    // Croissant de lune : un disque, moins un disque décalé
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y < 40 && (x + 4) ** 2 + (y + 2) ** 2 >= 32) r(110 + x, 22 + y, 1, 1, '#fff2cf')
    for (const x of this.tours) r(x.x, 80 - x.h - 2, Math.min(x.l, 130 - x.x), x.h + 2, x.proche ? '#171334' : '#2a2152')
    const lueurs = Array.from({ length: 12 }, (_, h) => force((n) => (n.role === 'melodie' || n.role === 'accords') && n.h % 12 === h, 1.6))
    for (const f of this.fenetres) {
      if (f.x > 127) continue
      const l = lueurs[f.h]!
      r(f.x, f.y, 2, 2, '#3b2f66')
      if (l > 0) { c.globalAlpha = Math.min(1, l * 1.5); r(f.x, f.y, 2, 2, f.couleur); c.globalAlpha = 1 }
    }
    // Pluie sur la vitre
    const pluie = lecteur.reglages.pluie, heure = performance.now() / 1000
    for (let i = 0; i < pluie * 70; i++) {
      const v = 60 + (i % 5) * 14, y = (heure * v + i * 37) % 76, x = 13 + ((i * 53.7 + Math.floor((heure * v + i * 37) / 76) * 31) % 115)
      r(x, 10 + y * 0.9, 1, 3, '#a9c8f088')
    }
    // Cadre
    for (const [x, y, l, h] of [[9, 7, 124, 3], [9, 78, 124, 4], [9, 7, 3, 74], [130, 7, 3, 74], [70, 10, 2, 70]] as const) { r(x, y, l, h, '#6b4a5e'); r(x, y, l, 1, '#8d657a') }

    // Lampe : elle respire avec la basse
    const basse = force((n) => n.role === 'basse', 0.9)
    c.globalAlpha = 0.07 + basse * 0.13
    for (const rayon of [36, 27, 18]) for (let y = -rayon; y <= rayon; y += 2) if (54 + y < 95) { const l = Math.round(Math.sqrt(rayon ** 2 - y ** 2)); r(156 - l, 54 + y, l * 2, 2, '#ffb95a') }
    c.globalAlpha = 1
    r(155, 50, 2, 44, '#4d3d63'); r(148, 92, 16, 3, '#4d3d63')
    r(148, 40, 16, 3, '#ffd99a'); r(146, 43, 20, 4, '#ffcf80'); r(144, 47, 24, 4, '#f7b562')

    // Bureau
    r(0, 95, L, 25, '#5a3a48'); r(0, 95, L, 2, '#80566a'); r(0, 104, L, 1, '#4a2f3e')

    this.cassette(r, 62, 84, joue ? t : 0, pos?.avancement ?? 0)
    // Tasse fumante
    r(122, 88, 9, 9, '#e8e4f0'); r(131, 90, 2, 4, '#e8e4f0'); r(123, 89, 7, 1, '#6a4030')
    for (let i = 0; i < 3; i++) r(125 + Math.sin(heure * 1.5 + i * 2) * 1.6, 84 - i * 4 - ((heure * 3) % 4), 1, 2, '#ffffff33')
    // Le chat, qui dodeline sur chaque temps
    const temps = pos && joue ? pos.t % 1 : 0.9
    this.chat(r, 20, 95, joue && temps < 0.35 ? 1 : 0, !joue)
  }

  private cassette(r: Rect, x: number, y: number, t: number, avancement: number) {
    r(x, y, 50, 13, '#2c2a48'); r(x, y, 50, 1, '#4c4a70'); r(x + 2, y + 2, 32, 9, '#12112a')
    r(x + 5, y + 3, 26, 7, '#d8d0ea'); r(x + 5, y + 3, 26, 1, '#ff7a9a'); r(x + 5, y + 9, 26, 1, '#4dbfd8')
    for (const [i, cx] of [11, 24].entries()) {
      const plein = i ? avancement : 1 - avancement, l = 3 + Math.round(plein * 2)
      r(x + cx - (l >> 1), y + 4, l, 5, '#3a2430'); r(x + cx - 1, y + 5, 3, 3, '#f4f0ff')
      const a = Math.floor(t * 4 + i) % 4
      r(x + cx + [0, 1, 0, -1][a]!, y + 6 + [-1, 0, 1, 0][a]!, 1, 1, '#12112a')
    }
    // Aiguilles lumineuses : le vrai volume
    const analyse = this.lecteur.analyse, niveaux = new Uint8Array(32)
    analyse?.getByteFrequencyData(niveaux)
    for (let i = 0; i < 6; i++) {
      const n = t ? Math.round((niveaux[[1, 2, 4, 7, 12, 20][i]!]! / 255) * 8) : 0
      for (let k = 0; k < 8; k++) r(x + 37 + i * 2, y + 10 - k, 1, 1, k < n ? (k > 5 ? '#ff5c7a' : '#5cff9d') : '#1c1a34')
    }
  }

  private chat(r: Rect, x: number, y: number, bas: number, dort: boolean) {
    const [robe, clair] = this.robe as [string, string]
    r(x, y + 1, 30, 1, '#4a2f3e')
    if (dort) {
      r(x + 2, y - 7, 24, 8, robe); r(x + 5, y - 9, 17, 2, robe); r(x + 7, y - 7, 11, 2, clair)
      r(x + 20, y - 6, 10, 7, robe); r(x + 20, y - 8, 2, 2, robe); r(x + 27, y - 8, 2, 2, robe); r(x + 22, y - 2, 2, 1, '#1a1428'); r(x + 26, y - 2, 2, 1, '#1a1428')
      return
    }
    r(x + 6, y - 14, 14, 15, robe); r(x + 4, y - 7, 18, 8, robe); r(x + 10, y - 10, 6, 9, clair)
    r(x - 1, y - 2, 6, 2, robe); r(x - 2, y - 5, 2, 4, robe)
    const h = y - 25 + bas
    r(x + 5, h, 16, 11, robe); r(x + 5, h - 3, 4, 3, robe); r(x + 17, h - 3, 4, 3, robe); r(x + 6, h - 2, 2, 2, '#d98a9a'); r(x + 18, h - 2, 2, 2, '#d98a9a')
    r(x + 8, h + 5, 3, 1, '#1a1428'); r(x + 15, h + 5, 3, 1, '#1a1428'); r(x + 12, h + 7, 2, 1, '#d98a9a')
    // Son casque
    r(x + 6, h - 1, 14, 1, '#ff5ce1'); r(x + 3, h + 3, 3, 6, '#ff5ce1'); r(x + 20, h + 3, 3, 6, '#ff5ce1')
  }
}
type Rect = (x: number, y: number, l: number, h: number, f: string) => void

function melange(couleurs: string[], t: number): string {
  const p = t * (couleurs.length - 1), i = Math.min(couleurs.length - 2, Math.floor(p)), k = p - i
  const v = (c: string, n: number) => parseInt(c.slice(1 + n * 2, 3 + n * 2), 16)
  return `rgb(${[0, 1, 2].map((n) => Math.round(v(couleurs[i]!, n) * (1 - k) + v(couleurs[i + 1]!, n) * k)).join()})`
}
