import { composer, graineSuivante, type Bibliotheque, type Morceau } from '@/moteur/composer'
import { Alea } from '@/moteur/hasard'
import { ROLES, type Mesure, type Role } from '@/moteur/types'
import { Atelier, memoriser } from './atelier'
import { REGLAGES, Studio, type Reglages } from './studio'

/** Un morceau en train d'être joué : ses propres entrées, pour pouvoir le faire disparaître en douceur. */
class Passage {
  private sorties = {} as Record<Role, GainNode>
  private boucles: AudioBufferSourceNode[] = []
  prochaine: number

  constructor(private studio: Studio, readonly morceau: Morceau, readonly debut: number, depuis = 0) {
    const { ctx } = studio
    this.prochaine = depuis
    for (const role of ROLES) { this.sorties[role] = ctx.createGain(); this.sorties[role].connect(studio.entrees[role]) }
    this.debut = debut - depuis * morceau.dureeMesure
    for (const { truc, moi } of morceau.textures) {
      const FONDU = 0.4
      const tampon = memoriser(ctx, `texture-${truc.id}-${truc.suit ? 0 : morceau.graine}`, truc.duree, 2, (s, taux, canal) => {
        // On calcule un peu plus long, et la fin se fond dans le début : la boucle ne s'entend pas.
        const f = Math.floor(FONDU * taux), long = new Float32Array(s.length + f)
        truc.remplir(long, taux, new Alea(truc.id, truc.suit ? 0 : morceau.graine, canal), moi)
        s.set(long.subarray(0, s.length))
        for (let i = 0; i < f; i++) { const k = i / f; s[i] = long[i]! * Math.sqrt(k) + long[s.length + i]! * Math.sqrt(1 - k) }
      })
      const source = ctx.createBufferSource(), g = ctx.createGain()
      source.buffer = tampon
      source.loop = true
      g.gain.setValueAtTime(0, debut)
      g.gain.linearRampToValueAtTime(truc.niveau ?? 1, debut + 1)
      source.connect(g).connect(truc.suit ? studio.pluie : this.sorties.texture)
      source.start(debut)
      this.boucles.push(source)
    }
  }

  get fin() { return this.debut + this.morceau.duree }
  quand(mesure: number, t = 0) { return this.debut + mesure * this.morceau.dureeMesure + (t * 60) / this.morceau.tempo }

  /** Programme une mesure entière. */
  programmer(energie: number, noter?: (n: NoteVue) => void) {
    const i = this.prochaine++, { pistes, tempo } = this.morceau
    for (const { truc, moi, notes } of pistes) {
      if ((truc.role === 'batterie' && energie < 0.3) || (truc.role === 'basse' && energie < 0.15)) continue
      for (const n of notes[i]!) {
        const quand = this.quand(i, n.t), g = truc.niveau ?? 1
        truc.sonner(new Atelier(this.studio.ctx, this.sorties[truc.role], quand, (n.d * 60) / tempo), { ...n, v: n.v * g * (0.7 + energie * 0.5) }, moi)
        if (n.pompe) this.studio.pomper(quand, n.pompe * n.v)
        noter?.({ quand, role: truc.role, h: n.h, v: n.v, voix: n.voix })
      }
    }
  }

  /** Disparaît en `duree` secondes à partir de `quand`. */
  eteindre(quand: number, duree: number) {
    for (const role of ROLES) this.sorties[role].gain.setTargetAtTime(0, quand, duree / 4)
    for (const b of this.boucles) b.stop(quand + duree)
    return quand + duree
  }
  debrancher() { for (const role of ROLES) this.sorties[role].disconnect() }
}

export interface NoteVue { quand: number; role: Role; h: number; v: number; voix?: string }

/** Le lecteur : enchaîne les morceaux sans fin. */
export class Lecteur {
  reglages: Reglages = { ...REGLAGES }
  readonly muets = new Set<Role>()
  /** Notes programmées, pour l'affichage */
  notes: NoteVue[] = []
  /** Appelé quand un nouveau morceau commence. */
  surMorceau?: (m: Morceau) => void
  private ctx?: AudioContext
  private studio?: Studio
  private passage?: Passage
  private suivant?: Passage
  private horloge?: ReturnType<typeof setInterval>
  private impose: Parameters<typeof composer>[2] = {}

  constructor(private biblio: Bibliotheque) {}

  get enLecture() { return this.ctx?.state === 'running' }
  get morceau() { return this.passage?.morceau }
  get analyse() { return this.studio?.analyse }
  get temps() { return this.ctx?.currentTime ?? 0 }

  /** À appeler depuis un clic la première fois : les navigateurs l'exigent. */
  jouer(graine: number, o: { impose?: Parameters<typeof composer>[2]; section?: Mesure['section'] } = {}) {
    if (!this.ctx) {
      // Sur iPhone, joue même quand le bouton silencieux est mis.
      const session = (navigator as { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'playback'
      this.ctx = new AudioContext({ latencyHint: 'playback' })
      this.studio = new Studio(this.ctx, this.reglages)
      for (const r of this.muets) this.studio.couper(r, true)
      this.horloge = setInterval(() => this.avancer(), 200)
      document.addEventListener('visibilitychange', () => this.avancer())
    }
    void this.ctx.resume()
    this.impose = o.impose ?? {}
    const t = this.ctx.currentTime
    for (const p of [this.passage, this.suivant]) if (p) { p.eteindre(t, 0.5); setTimeout(() => p.debrancher(), 2500) }
    this.suivant = undefined
    this.notes = this.notes.filter((n) => n.quand <= t)
    const m = composer(graine, this.biblio, this.impose)
    this.passage = new Passage(this.studio!, m, t + (this.passage ? 0.45 : 0.15), Math.max(0, m.mesures.findIndex((x) => x.section === o.section)))
    this.avancer()
    this.surMorceau?.(m)
  }

  pause() { return this.ctx?.suspend() }
  reprendre() { return this.ctx?.resume() }
  passer() { if (this.morceau) this.jouer(graineSuivante(this.morceau.graine), { impose: this.impose }) }

  regler(r: Partial<Reglages>) { Object.assign(this.reglages, r); this.studio?.regler(this.reglages) }
  couper(role: Role, muet: boolean) { muet ? this.muets.add(role) : this.muets.delete(role); this.studio?.couper(role, muet) }

  /** Où en est-on ? `t` en temps dans la mesure. */
  position(): { mesure: Mesure; t: number; avancement: number } | undefined {
    const p = this.passage
    if (!p) return
    const { mesures, dureeMesure, duree } = p.morceau, s = Math.max(0, this.temps - p.debut)
    const i = Math.min(mesures.length - 1, Math.floor(s / dureeMesure))
    return { mesure: mesures[i]!, t: Math.min(3.999, ((s - i * dureeMesure) / dureeMesure) * 4), avancement: Math.min(1, s / duree) }
  }

  private avancer() {
    if (!this.ctx || !this.passage) return
    const t = this.ctx.currentTime
    // En arrière-plan, le navigateur ne nous réveille plus qu'une fois par seconde au mieux : on prend de l'avance.
    const avance = document.hidden ? 8 : 1.2
    const programmer = (p: Passage) => { while (p.prochaine < p.morceau.mesures.length && p.quand(p.prochaine) < t + avance) p.programmer(this.reglages.energie, (n) => this.notes.push(n)) }
    programmer(this.passage)
    // Le morceau s'achève : le suivant commence après un silence, où ne reste que le grain.
    if (!this.suivant && this.passage.fin < t + avance + 2) {
      this.suivant = new Passage(this.studio!, composer(graineSuivante(this.passage.morceau.graine), this.biblio, this.impose), this.passage.fin + 2)
      this.passage.eteindre(this.passage.fin + 2, 2)
    }
    if (this.suivant) {
      programmer(this.suivant)
      if (t >= this.suivant.debut) {
        const vieux = this.passage
        setTimeout(() => vieux.debrancher(), 6000)
        this.passage = this.suivant
        this.suivant = undefined
        this.surMorceau?.(this.passage.morceau)
      }
    }
    this.notes = this.notes.filter((n) => n.quand > t - 2)
  }

  arreter() { clearInterval(this.horloge); void this.ctx?.close(); this.ctx = this.studio = this.passage = this.suivant = undefined }
}

/** Calcule un extrait d'un coup, sans l'écouter : sert à vérifier volumes et équilibre. */
export async function calculer(morceau: Morceau, o: { depuis?: number; mesures?: number; reglages?: Partial<Reglages>; seul?: Role } = {}): Promise<AudioBuffer> {
  const { depuis = 0, mesures = 4 } = o, fin = Math.min(morceau.mesures.length, depuis + mesures)
  const ctx = new OfflineAudioContext(2, Math.ceil((fin - depuis) * morceau.dureeMesure * 44100), 44100), r = { ...REGLAGES, ...o.reglages }
  const studio = new Studio(ctx, r)
  if (o.seul) for (const role of ROLES) if (role !== o.seul) studio.couper(role, true)
  const p = new Passage(studio, morceau, 0, depuis)
  while (p.prochaine < fin) p.programmer(r.energie)
  return ctx.startRendering()
}
