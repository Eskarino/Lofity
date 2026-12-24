import { Alea } from '@/moteur/hasard'
import { ROLES, type Role } from '@/moteur/types'
import { memoriser } from './atelier'

/** Réglages en direct, de 0 à 1. C'est aussi la porte d'entrée pour un autre projet. */
export interface Reglages {
  volume: number
  /** 0 : étouffé, comme derrière un mur. 1 : clair. */
  lumiere: number
  pluie: number
  /** Sous 0,3 la batterie se tait ; sous 0,15 la basse aussi. */
  energie: number
}
export const REGLAGES: Reglages = { volume: 0.8, lumiere: 0.5, pluie: 0, energie: 0.6 }

const MELANGE: Record<Role, { volume: number; echo: number }> = {
  accords: { volume: 0.42, echo: 0.22 }, basse: { volume: 0.25, echo: 0 }, batterie: { volume: 0.4, echo: 0.05 }, melodie: { volume: 0.36, echo: 0.35 }, texture: { volume: 2.2, echo: 0 },
}

/** La table de mixage : c'est elle qui donne le grain « vieille cassette ». Marche en direct comme en calcul différé. */
export class Studio {
  readonly entrees = {} as Record<Role, GainNode>
  readonly analyse: AnalyserNode
  readonly pluie: GainNode
  private coupures = {} as Record<Role, GainNode>
  private filtre: BiquadFilterNode
  private volume: GainNode
  private pompe: GainNode

  constructor(readonly ctx: BaseAudioContext, r: Reglages = REGLAGES) {
    const gain = (v: number, vers?: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; if (vers) g.connect(vers); return g }
    // Sortie : un compresseur doux, le volume, puis un arrêt net avant la saturation numérique.
    this.analyse = ctx.createAnalyser()
    this.analyse.fftSize = 512
    this.analyse.connect(ctx.destination)
    const garde = new DynamicsCompressorNode(ctx, { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.08 })
    garde.connect(this.analyse)
    this.volume = gain(r.volume ** 2 * SORTIE, garde)
    const colle = new DynamicsCompressorNode(ctx, { threshold: -20, knee: 12, ratio: 2.5, attack: 0.02, release: 0.25 })
    colle.connect(this.volume)

    // Bande : la vitesse n'est jamais tout à fait constante, donc la hauteur ondule.
    const bande = ctx.createDelay(0.1)
    bande.delayTime.value = 0.02
    for (const [f, prof] of [[0.45, 0.0011], [5.3, 0.00004]] as const) {
      const lfo = ctx.createOscillator()
      lfo.frequency.value = f
      lfo.connect(gain(prof, bande.delayTime as unknown as AudioNode))
      lfo.start()
    }
    bande.connect(colle)
    this.filtre = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: coupure(r.lumiere), Q: 0.5 })
    this.filtre.connect(bande)
    const chaleur = ctx.createWaveShaper(), courbe = new Float32Array(1025)
    for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; courbe[i] = Math.tanh(1.8 * x) / Math.tanh(1.8) }
    chaleur.curve = courbe
    chaleur.oversample = '2x'
    chaleur.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 32 })).connect(this.filtre)

    // Pièce : un écho court et sourd.
    const piece = ctx.createConvolver()
    piece.buffer = memoriser(ctx, 'piece', 1.9, 2, (s, taux, canal) => {
      const a = new Alea('piece', canal)
      let doux = 0
      for (let i = 0; i < s.length; i++) s[i] = (doux += (a.entre(-1, 1) - doux) * 0.35) * Math.exp((-i / taux) * 3.4) * Math.min(1, i / (taux * 0.012))
    })
    piece.connect(chaleur)
    this.pompe = gain(1, chaleur)
    for (const role of ROLES) {
      const m = MELANGE[role], coupe = gain(1, role === 'texture' ? colle : role === 'accords' || role === 'melodie' ? this.pompe : chaleur)
      if (m.echo) coupe.connect(gain(m.echo, piece))
      this.coupures[role] = coupe
      this.entrees[role] = gain(m.volume, coupe)
    }
    this.pluie = gain(r.pluie, this.entrees.texture)
  }

  regler(r: Reglages) {
    const t = this.ctx.currentTime
    this.volume.gain.setTargetAtTime(r.volume ** 2 * SORTIE, t, 0.05)
    this.filtre.frequency.setTargetAtTime(coupure(r.lumiere), t, 0.2)
    this.pluie.gain.setTargetAtTime(r.pluie, t, 0.4)
  }
  couper(role: Role, muet: boolean) { this.coupures[role].gain.setTargetAtTime(muet ? 0 : 1, this.ctx.currentTime, 0.04) }
  /** Accords et mélodie s'effacent un instant, puis reviennent. */
  pomper(quand: number, force: number) {
    this.pompe.gain.setTargetAtTime(1 - force, quand, 0.012)
    this.pompe.gain.setTargetAtTime(1, quand + 0.08, 0.11)
  }
}
const coupure = (lumiere: number) => 1400 * 10 ** lumiere
/** Marge avant la saturation, volume à fond */
const SORTIE = 0.8
