import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ASOCIADOS } from '@/content/asociados'

// Comprueba los datos publicados de la franja de asociados (no los de la demo local).
describe('asociados', () => {
  it('cada id es único y sirve de nombre de archivo', () => {
    const ids = ASOCIADOS.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('cada sitio es una URL https completa y cada nombre está escrito', () => {
    for (const a of ASOCIADOS) {
      expect(new URL(a.url).protocol).toBe('https:')
      expect(a.nombre.trim()).not.toBe('')
      expect(a.nombre).not.toMatch(/\[|example/i)
    }
  })

  it('si hay logo, el archivo existe en public/asociados/ y declara sus medidas', () => {
    for (const { logo } of ASOCIADOS) {
      if (!logo) continue
      // `<id>.svg`, o el derivado de un PNG: `<id>-<ancho>.webp` (pnpm images).
      expect(logo.src).toMatch(/^\/asociados\/[a-z0-9-]+(\.svg|-\d+\.webp)$/)
      expect(existsSync(join('public', logo.src))).toBe(true)
      expect(logo.ancho).toBeGreaterThan(0)
      expect(logo.alto).toBeGreaterThan(0)
    }
  })
})
