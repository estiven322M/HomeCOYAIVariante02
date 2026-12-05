import { useSyncExternalStore } from 'react'
import {
  CLAVE,
  FUENTES_NEGRITA,
  ID_FUENTES_NEGRITA,
  NOMBRES_ATRIBUTOS,
  POR_DEFECTO,
  activos,
  aJson,
  atributos,
  desdeJson,
  type Entorno,
  type Preferencias,
} from './preferencias'

/**
 * Estado del panel de accesibilidad, compartido por toda la app. En el servidor y durante la hidratación vale lo de
 * por defecto (el HTML prerenderizado no sabe nada del visitante); después, lo guardado. Cada cambio se guarda en
 * localStorage, se aplica a <html> y avisa a quien escuche (panel, videos, guía). El contraste del sistema y el tipo
 * de puntero se siguen en vivo.
 */
export type Estado = { prefs: Preferencias; entorno: Entorno; activos: number }

const SERVIDOR: Estado = {
  prefs: POR_DEFECTO,
  entorno: { contrasteSistema: false, punteroFino: false },
  activos: 0,
}

const CONTRASTE = '(prefers-contrast: more)'
const PUNTERO_FINO = '(hover: hover) and (pointer: fine)'

let estado: Estado | null = null
const oyentes = new Set<() => void>()

function leerGuardado(): Preferencias {
  try {
    return desdeJson(localStorage.getItem(CLAVE))
  } catch {
    return POR_DEFECTO
  }
}

const coincide = (q: string) => typeof window.matchMedia === 'function' && window.matchMedia(q).matches

function leerEntorno(): Entorno {
  return { contrasteSistema: coincide(CONTRASTE), punteroFino: coincide(PUNTERO_FINO) }
}

/** Pone y quita los atributos de <html> y el <link> de los pesos de negrita. */
export function aplicar(p: Preferencias, e: Entorno, doc: Document = document) {
  const html = doc.documentElement
  const nuevos = atributos(p, e)
  for (const nombre of NOMBRES_ATRIBUTOS) {
    if (nombre in nuevos) html.setAttribute(nombre, nuevos[nombre]!)
    else html.removeAttribute(nombre)
  }
  const link = doc.getElementById(ID_FUENTES_NEGRITA)
  if (p.negrita && !link) {
    const l = doc.createElement('link')
    l.rel = 'stylesheet'
    l.id = ID_FUENTES_NEGRITA
    l.href = FUENTES_NEGRITA
    doc.head.appendChild(l)
  }
}

function fijar(prefs: Preferencias, entorno: Entorno) {
  estado = { prefs, entorno, activos: activos(prefs, entorno) }
  aplicar(prefs, entorno)
  for (const avisar of oyentes) avisar()
}

function actual(): Estado {
  if (!estado) {
    const prefs = leerGuardado()
    const entorno = leerEntorno()
    estado = { prefs, entorno, activos: activos(prefs, entorno) }
  }
  return estado
}

function guardar(p: Preferencias) {
  try {
    const json = aJson(p)
    if (json === '{}') localStorage.removeItem(CLAVE)
    else localStorage.setItem(CLAVE, json)
  } catch {
    // Sin almacenamiento la preferencia dura lo que la página.
  }
}

/** Cambia una o varias preferencias, las guarda y las aplica. */
export function cambiar(parcial: Partial<Preferencias>) {
  const { prefs, entorno } = actual()
  const nuevas = { ...prefs, ...parcial }
  guardar(nuevas)
  fijar(nuevas, entorno)
}

/** Todo a «Normal», incluido el contraste: vuelve a seguir al sistema. */
export function restablecer() {
  guardar(POR_DEFECTO)
  fijar(POR_DEFECTO, actual().entorno)
}

/** Escucha al sistema (contraste, puntero) y a otras pestañas mientras haya alguien suscrito. */
let desconectar: (() => void) | null = null

function conectar() {
  const consultas =
    typeof window.matchMedia === 'function' ? [CONTRASTE, PUNTERO_FINO].map((q) => window.matchMedia(q)) : []
  const alCambiar = () => fijar(actual().prefs, leerEntorno())
  // Otra pestaña cambió las preferencias: se aplican también aquí.
  const alGuardar = (ev: StorageEvent) => {
    if (ev.key === CLAVE) fijar(leerGuardado(), actual().entorno)
  }
  for (const c of consultas) c.addEventListener?.('change', alCambiar)
  window.addEventListener('storage', alGuardar)
  return () => {
    for (const c of consultas) c.removeEventListener?.('change', alCambiar)
    window.removeEventListener('storage', alGuardar)
  }
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar)
  desconectar ??= conectar()
  return () => {
    oyentes.delete(avisar)
    if (oyentes.size === 0) {
      desconectar?.()
      desconectar = null
    }
  }
}

/** Para las pruebas: olvida el estado leído. */
export function reiniciarParaPruebas() {
  estado = null
}

export function useAccesibilidad(): Estado {
  return useSyncExternalStore(suscribir, actual, () => SERVIDOR)
}
