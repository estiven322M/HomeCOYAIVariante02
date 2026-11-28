// El script de <head> y `leerFiltro` tienen que entender lo mismo por «la URL trae un filtro».
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LANGS, ROUTES } from '@/shared/i18n/routes'
import { ATRIBUTO_PENDIENTE, descubrirFiltrado, FILTRO_BOOT_SCRIPT, TOPE_MS } from './galeria-boot'
import { consultaDe, leerFiltro, PARAMETROS_FILTRO } from './galeria-url'

const conocidos = { temas: ['territorio', 'lengua'], eventos: ['minga'] }
const oculto = () => document.documentElement.hasAttribute(ATRIBUTO_PENDIENTE)

/** Ejecuta el script como en el navegador, con la URL dada. */
const ejecutar = (pathname: string, search: string) => {
  new Function('location', FILTRO_BOOT_SCRIPT)({ pathname, search })
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  descubrirFiltrado()
})

describe('script de <head> de la Galería', () => {
  it.each([
    '',
    '?utm_source=x',
    '?temas=territorio',
    '?TEMA=territorio',
    '?tema=territorio',
    '?anio=2025',
    '?evento=minga',
    '?tema=lengua&anio=2024&utm_source=x',
    '?%74ema=territorio', // nombre codificado: los dos lo decodifican
    '?x=1&anio=1999',
  ])('actúa en «%s» exactamente cuando trae un parámetro de filtro', (search) => {
    ejecutar(ROUTES.galeria.es, search)
    const params = new URLSearchParams(search)
    expect(oculto()).toBe(PARAMETROS_FILTRO.some((p) => params.has(p)))
    // Nunca se queda sin ocultar un filtro que luego se va a aplicar.
    if (Object.keys(leerFiltro(search, conocidos)).length > 0) expect(oculto()).toBe(true)
  })

  it('oculta para todo filtro que la propia Galería escribe', () => {
    for (const filtro of [{ tema: 'territorio' }, { anio: 2025 }, { evento: 'minga' }]) {
      const search = consultaDe(filtro)
      expect(leerFiltro(search, conocidos)).toEqual(filtro)
      ejecutar(ROUTES.galeria.es, search)
      expect(oculto(), search).toBe(true)
      descubrirFiltrado()
    }
  })

  it.each(LANGS)('solo en la Galería, con o sin barra final (%s)', (lang) => {
    for (const path of [ROUTES.galeria[lang], ROUTES.galeria[lang].slice(0, -1)]) {
      ejecutar(path, '?tema=territorio')
      expect(oculto(), path).toBe(true)
      descubrirFiltrado()
    }
    ejecutar(ROUTES.eventos[lang], '?tema=territorio')
    expect(oculto()).toBe(false)
  })

  it('si nadie aplica el filtro, a los 1,5 s se muestra igual', () => {
    expect(TOPE_MS).toBe(1500)
    ejecutar(ROUTES.galeria.es, '?tema=territorio')
    vi.advanceTimersByTime(TOPE_MS - 1)
    expect(oculto()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(oculto()).toBe(false)
  })
})
