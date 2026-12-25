import { build, type Rolldown } from 'vite'
import { expect, it } from 'vitest'
import { creerLofity } from '@/lofity'

it('la porte garde tout ce dont Pixity se sert', async () => {
  const m = await creerLofity()
  for (const nom of ['jouer', 'pause', 'reprendre', 'passer', 'regler'] as const) expect(m[nom], nom).toBeTypeOf('function')
  expect(m.enLecture).toBe(false)
  m.regler({ pluie: 0.8, energie: 0.2, lumiere: 0.3 })
  expect(m.reglages).toMatchObject({ pluie: 0.8, energie: 0.2, lumiere: 0.3 })
})

it('le site publie lofity.js, à une adresse fixe', async () => {
  const { output } = (await build({ logLevel: 'silent', build: { write: false } })) as Rolldown.RolldownOutput
  const porte = output.find((f) => f.fileName === 'lofity.js')
  expect(porte?.type === 'chunk' && porte.exports).toContain('creerLofity')
}, 30_000)
