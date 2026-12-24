import { Alea } from '@/moteur/hasard'

interface Enveloppe {
  /** Volume au plus fort */
  niveau?: number
  /** Secondes pour monter, puis pour s'éteindre une fois la note lâchée */
  attaque?: number
  relache?: number
  /** Secondes pour retomber pendant que la note est tenue (absent : elle reste pleine) */
  declin?: number
  /** Départ retardé, en secondes */
  apres?: number
  /** Durée tenue, en secondes (celle de la note par défaut) */
  tenue?: number
}
interface Filtre { type?: BiquadFilterType; freq: number; vers?: number; en?: number; q?: number }

/** Sons calculés une fois pour toutes, par sortie audio. */
const caches = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>()
export function memoriser(ctx: BaseAudioContext, cle: string, secondes: number, canaux: number, remplir: (donnees: Float32Array, taux: number, canal: number) => void): AudioBuffer {
  let c = caches.get(ctx)
  if (!c) caches.set(ctx, (c = new Map()))
  let b = c.get(cle)
  if (!b) {
    b = ctx.createBuffer(canaux, Math.ceil(secondes * ctx.sampleRate), ctx.sampleRate)
    for (let i = 0; i < canaux; i++) remplir(b.getChannelData(i), ctx.sampleRate, i)
    c.set(cle, b)
  }
  return b
}

/** Les outils pour fabriquer le son d'une note. Un truc n'utilise rien d'autre. */
export class Atelier {
  constructor(readonly ctx: BaseAudioContext, private sortie: AudioNode, readonly quand: number, readonly duree: number) {}

  freq(h: number) { return 440 * 2 ** ((h - 69) / 12) }

  private volume(e: Enveloppe): { entree: GainNode; debut: number; fin: number } {
    const { niveau = 1, attaque = 0.005, relache = 0.1, declin, apres = 0, tenue = this.duree } = e
    const g = this.ctx.createGain(), debut = this.quand + apres, lache = debut + Math.max(tenue, attaque)
    g.gain.setValueAtTime(0, debut)
    g.gain.linearRampToValueAtTime(niveau, debut + attaque)
    if (declin) g.gain.setTargetAtTime(0, debut + attaque, declin)
    g.gain.setTargetAtTime(0, lache, relache / 3)
    g.connect(this.sortie)
    return { entree: g, debut, fin: lache + relache * 2.5 }
  }

  private filtrer(sortie: AudioNode, f: Filtre | undefined, debut: number): AudioNode {
    if (!f) return sortie
    const b = this.ctx.createBiquadFilter()
    b.type = f.type ?? 'lowpass'
    b.frequency.setValueAtTime(f.freq, debut)
    if (f.vers) b.frequency.exponentialRampToValueAtTime(f.vers, debut + (f.en ?? 0.2))
    b.Q.value = f.q ?? 0.7
    b.connect(sortie)
    return b
  }

  /** Une onde simple. `depuis` : fréquence de départ, qui glisse vers `freq` en `glisse` secondes. */
  onde(o: Enveloppe & { type?: OscillatorType; freq: number; depuis?: number; glisse?: number; filtre?: Filtre; vibrato?: { vitesse: number; cents: number } }) {
    const { entree, debut, fin } = this.volume(o), osc = this.ctx.createOscillator()
    osc.type = o.type ?? 'sine'
    osc.frequency.setValueAtTime(o.depuis ?? o.freq, debut)
    if (o.depuis) osc.frequency.exponentialRampToValueAtTime(o.freq, debut + (o.glisse ?? 0.05))
    if (o.vibrato) {
      const lfo = this.ctx.createOscillator(), prof = this.ctx.createGain()
      lfo.frequency.value = o.vibrato.vitesse
      prof.gain.setValueAtTime(0, debut)
      prof.gain.linearRampToValueAtTime(o.vibrato.cents, debut + 0.5)
      lfo.connect(prof).connect(osc.detune)
      lfo.start(debut)
      lfo.stop(fin)
    }
    osc.connect(this.filtrer(entree, o.filtre, debut))
    osc.start(debut)
    osc.stop(fin)
  }

  /** Deux ondes dont l'une secoue l'autre : cloches, pianos électriques. `eclat` retombe en `eteint` secondes. */
  cloche(o: Enveloppe & { freq: number; ratio: number; eclat: number; eteint: number }) {
    const { entree, debut, fin } = this.volume(o)
    const porteuse = this.ctx.createOscillator(), mod = this.ctx.createOscillator(), prof = this.ctx.createGain()
    porteuse.frequency.value = o.freq
    mod.frequency.value = o.freq * o.ratio
    prof.gain.setValueAtTime(o.freq * o.ratio * o.eclat, debut)
    prof.gain.setTargetAtTime(o.freq * o.ratio * o.eclat * 0.12, debut, o.eteint)
    mod.connect(prof).connect(porteuse.frequency)
    porteuse.connect(entree)
    for (const x of [porteuse, mod]) { x.start(debut); x.stop(fin) }
  }

  /** Une corde pincée. `eclat` de 0 (feutrée) à 1 (claquante). */
  corde(o: Enveloppe & { h: number; eclat?: number }) {
    const h = Math.round(o.h), eclat = o.eclat ?? 0.4
    const tampon = memoriser(this.ctx, `corde${h}-${eclat}`, 3, 1, (s, taux) => {
      // Un souffle qui tourne en rond et s'adoucit à chaque tour.
      const periode = taux / this.freq(h) - 0.5, n = Math.floor(periode), reste = periode - n
      const alea = new Alea('corde', h), roue = new Float32Array(n + 1)
      let doux = 0
      for (let i = 0; i <= n; i++) roue[i] = doux += (alea.entre(-1, 1) - doux) * (0.12 + eclat * 0.8)
      const moyenne = roue.reduce((a, b) => a + b, 0) / roue.length, max = Math.max(...roue.map((v) => Math.abs(v - moyenne)))
      let avant = 0
      for (let i = 0; i < s.length; i++) {
        const v = i <= n ? (roue[i]! - moyenne) / max : (s[i - n]! * (1 - reste) + (s[i - n - 1] ?? 0) * reste)
        s[i] = i <= n ? v : (v + avant) * 0.4985
        avant = v
      }
    })
    const { entree, debut, fin } = this.volume(o), source = this.ctx.createBufferSource()
    source.buffer = tampon
    source.connect(entree)
    source.start(debut)
    source.stop(fin)
  }

  /** Un souffle : percussions, attaques, air dans une flûte. */
  bruit(o: Enveloppe & { filtre?: Filtre }) {
    const tampon = memoriser(this.ctx, 'bruit', 2, 1, (s) => { const a = new Alea('bruit'); for (let i = 0; i < s.length; i++) s[i] = a.entre(-1, 1) })
    const { entree, debut, fin } = this.volume(o), source = this.ctx.createBufferSource()
    source.buffer = tampon
    source.loop = true
    source.connect(this.filtrer(entree, o.filtre, debut))
    // Pas toujours le même morceau de souffle, sinon l'oreille reconnaît le motif.
    source.start(debut, (debut * 7.13) % 1.9)
    source.stop(fin)
  }
}
