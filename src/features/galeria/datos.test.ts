// Reglas de los datos de la Galería. Hoy la lista está vacía: estas pruebas protegen lo que se añada.
import { describe, expect, it } from 'vitest'
import { COLLAGE, FOTOS, LADO_GRANDE, type FotoGaleria } from '@/content/galeria'
import { publicarFoto, srcSetDe } from './fotos'

const fotos: readonly FotoGaleria[] = FOTOS
const collage: readonly string[] = COLLAGE

describe('datos de la Galería', () => {
  it('cada foto tiene un id y un archivo propios, con nombre apto para URL', () => {
    for (const campo of ['id', 'archivo'] as const) {
      const valores = fotos.map((f) => f[campo])
      expect(new Set(valores).size, campo).toBe(valores.length)
      for (const v of valores) expect(v, campo).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
  })

  it('el tamaño de cada versión grande es posible', () => {
    for (const f of fotos) {
      expect(Math.min(f.ancho, f.alto), f.id).toBeGreaterThan(0)
      expect(Math.max(f.ancho, f.alto), f.id).toBeLessThanOrEqual(LADO_GRANDE)
    }
  })

  it('el collage está vacío o tiene cinco fotos distintas que existen', () => {
    if (collage.length === 0) return
    expect(new Set(collage).size).toBe(5)
    for (const id of collage) expect(fotos.map((f) => f.id)).toContain(id)
  })
})

describe('publicarFoto', () => {
  const foto: FotoGaleria = { id: 'a', archivo: 'rio', tema: 'territorio', anio: 2025, ancho: 1280, alto: 960 }

  it('arma las miniaturas y la versión grande desde el nombre base', () => {
    const p = publicarFoto(foto, { alt: 'Río' })
    expect(srcSetDe(p)).toBe('/galeria/rio-400.webp 400w, /galeria/rio-800.webp 800w')
    expect(p.grande).toEqual({ src: '/galeria/rio-grande.webp', ancho: 1280, alto: 960 })
    expect(p.pie).toBeUndefined()
    expect(p.evento).toBeUndefined()
  })

  it('no declara anchos mayores que el original', () => {
    expect(srcSetDe(publicarFoto({ ...foto, ancho: 588 }, { alt: 'Río' }))).toBe(
      '/galeria/rio-400.webp 400w, /galeria/rio-800.webp 588w',
    )
    expect(publicarFoto({ ...foto, ancho: 320 }, { alt: 'Río' }).miniaturas).toHaveLength(1)
  })

  it('el evento solo se publica con su nombre', () => {
    expect(publicarFoto({ ...foto, evento: 'minga' }, { alt: 'Río' }, 'Minga').evento).toEqual({
      id: 'minga',
      nombre: 'Minga',
    })
    expect(publicarFoto({ ...foto, evento: 'minga' }, { alt: 'Río' }).evento).toBeUndefined()
  })
})
