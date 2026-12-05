import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { A11Y_BOOT_SCRIPT } from './boot-script'
import {
  CLAVE,
  ID_FUENTES_NEGRITA,
  INTERRUPTORES,
  NOMBRES_ATRIBUTOS,
  POR_DEFECTO,
  aJson,
  activos,
  atributos,
  desdeJson,
  type Entorno,
  type Preferencias,
} from './preferencias'
import { cambiar, reiniciarParaPruebas, restablecer } from './store'

const ESCRITORIO: Entorno = { contrasteSistema: false, punteroFino: true }
const TACTIL: Entorno = { contrasteSistema: false, punteroFino: false }
const html = () => document.documentElement
const atributosDeHtml = () =>
  Object.fromEntries(NOMBRES_ATRIBUTOS.filter((n) => html().hasAttribute(n)).map((n) => [n, html().getAttribute(n)]))

/** matchMedia simulado: `consultas` son las que coinciden. */
function simularMedios(consultas: string[]) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q) => ({ matches: consultas.includes(q), media: q, addEventListener() {}, removeEventListener() {} }) as never,
  )
}

function limpiar() {
  for (const n of NOMBRES_ATRIBUTOS) html().removeAttribute(n)
  document.getElementById(ID_FUENTES_NEGRITA)?.remove()
  localStorage.clear()
  reiniciarParaPruebas()
}

beforeEach(limpiar)
afterEach(() => {
  vi.restoreAllMocks()
  limpiar()
})

describe('preferencias', () => {
  it('por defecto no hay ningún atributo ni ajuste activo', () => {
    expect(atributos(POR_DEFECTO, ESCRITORIO)).toEqual({})
    expect(activos(POR_DEFECTO, ESCRITORIO)).toBe(0)
    expect(aJson(POR_DEFECTO)).toBe('{}')
  })

  it('cada opción pone su atributo y cuenta como un ajuste', () => {
    expect(atributos({ ...POR_DEFECTO, texto: 'grande' }, ESCRITORIO)).toEqual({ 'data-a11y-texto': 'grande' })
    expect(atributos({ ...POR_DEFECTO, texto: 'muy-grande' }, ESCRITORIO)).toEqual({ 'data-a11y-texto': 'muy-grande' })
    expect(atributos({ ...POR_DEFECTO, contraste: true }, ESCRITORIO)).toEqual({ 'data-a11y-contraste': '' })
    for (const k of INTERRUPTORES) {
      const p = { ...POR_DEFECTO, [k]: true }
      expect(atributos(p, ESCRITORIO), k).toEqual({ [`data-a11y-${k}`]: '' })
      expect(activos(p, ESCRITORIO), k).toBe(1)
    }
  })

  it('alto contraste: sigue al sistema salvo que el visitante lo haya elegido', () => {
    const sistema: Entorno = { ...ESCRITORIO, contrasteSistema: true }
    expect(atributos(POR_DEFECTO, sistema)).toEqual({ 'data-a11y-contraste': '' })
    expect(activos(POR_DEFECTO, sistema)).toBe(1)
    expect(atributos({ ...POR_DEFECTO, contraste: false }, sistema)).toEqual({})
    expect(atributos({ ...POR_DEFECTO, contraste: true }, ESCRITORIO)).toEqual({ 'data-a11y-contraste': '' })
  })

  it('la guía de lectura no existe sin puntero fino: ni atributo ni cuenta', () => {
    const p = { ...POR_DEFECTO, guia: true }
    expect(atributos(p, TACTIL)).toEqual({})
    expect(activos(p, TACTIL)).toBe(0)
  })

  it('guarda solo lo que cambia y descarta lo desconocido o mal formado', () => {
    const p: Preferencias = { ...POR_DEFECTO, texto: 'grande', contraste: false, pausa: true }
    expect(JSON.parse(aJson(p))).toEqual({ texto: 'grande', contraste: false, pausa: true })
    expect(desdeJson(aJson(p))).toEqual(p)
    expect(desdeJson('{"texto":"enorme","pausa":"si","negrita":true,"otra":1}')).toEqual({
      ...POR_DEFECTO,
      negrita: true,
    })
    for (const roto of [null, '', 'no es json', '[]', '42', 'null'])
      expect(desdeJson(roto), String(roto)).toEqual(POR_DEFECTO)
  })
})

describe('script de <head>', () => {
  const ejecutar = () => new Function(A11Y_BOOT_SCRIPT)()

  const casos: [string, Partial<Preferencias>, string[]][] = [
    ['nada guardado', {}, []],
    ['todo', { texto: 'muy-grande', contraste: true, ...Object.fromEntries(INTERRUPTORES.map((k) => [k, true])) }, []],
    ['contraste del sistema', {}, ['(prefers-contrast: more)']],
    ['contraste del sistema apagado por el visitante', { contraste: false }, ['(prefers-contrast: more)']],
    ['guía con ratón', { guia: true }, ['(hover: hover) and (pointer: fine)']],
    ['guía en táctil', { guia: true }, []],
  ]

  it.each(casos)('da los mismos atributos que atributos(): %s', (_, guardado, medios) => {
    simularMedios(medios)
    const p = { ...POR_DEFECTO, ...guardado }
    localStorage.setItem(CLAVE, aJson(p))
    ejecutar()
    const entorno: Entorno = {
      contrasteSistema: medios.includes('(prefers-contrast: more)'),
      punteroFino: medios.includes('(hover: hover) and (pointer: fine)'),
    }
    expect(atributosDeHtml()).toEqual(atributos(p, entorno))
  })

  it('carga los pesos de negrita solo con esa opción', () => {
    simularMedios([])
    ejecutar()
    expect(document.getElementById(ID_FUENTES_NEGRITA)).toBeNull()
    localStorage.setItem(CLAVE, '{"negrita":true}')
    ejecutar()
    expect(document.getElementById(ID_FUENTES_NEGRITA)).toHaveAttribute('rel', 'stylesheet')
  })

  it('no falla sin localStorage ni con datos rotos', () => {
    simularMedios([])
    localStorage.setItem(CLAVE, '{roto')
    expect(ejecutar).not.toThrow()
    expect(atributosDeHtml()).toEqual({})
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    expect(ejecutar).not.toThrow()
  })
})

describe('store', () => {
  it('cambiar guarda, aplica a <html> y restablecer lo borra todo', () => {
    simularMedios(['(hover: hover) and (pointer: fine)'])
    cambiar({ texto: 'grande', enlaces: true })
    expect(JSON.parse(localStorage.getItem(CLAVE)!)).toEqual({ texto: 'grande', enlaces: true })
    expect(atributosDeHtml()).toEqual({ 'data-a11y-texto': 'grande', 'data-a11y-enlaces': '' })
    cambiar({ texto: 'normal' })
    expect(atributosDeHtml()).toEqual({ 'data-a11y-enlaces': '' })
    restablecer()
    expect(localStorage.getItem(CLAVE)).toBeNull()
    expect(atributosDeHtml()).toEqual({})
  })

  it('apagar el contraste del sistema se guarda; restablecer vuelve a seguir al sistema', () => {
    simularMedios(['(prefers-contrast: more)'])
    cambiar({ contraste: false })
    expect(localStorage.getItem(CLAVE)).toBe('{"contraste":false}')
    expect(html().hasAttribute('data-a11y-contraste')).toBe(false)
    restablecer()
    expect(html().hasAttribute('data-a11y-contraste')).toBe(true)
  })

  it('sin localStorage sigue funcionando en la página', () => {
    simularMedios([])
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('lleno')
    })
    expect(() => cambiar({ pausa: true })).not.toThrow()
    expect(html().hasAttribute('data-a11y-pausa')).toBe(true)
  })
})
