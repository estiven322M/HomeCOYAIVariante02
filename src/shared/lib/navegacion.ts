/**
 * Estado que una página guarda en el historial cuando cambia la URL o añade una entrada SIN ser una navegación para el
 * visitante: filtros en la URL, un diálogo abierto (visor de fotos, ficha de Proyectos).
 *
 * Esas navegaciones van con `preventScrollReset` y SIN ancla: React Router desplaza hasta el #ancla de la URL antes de
 * mirar `preventScrollReset`, así que conservarla movería la página.
 */
export type EstadoInterfaz = {
  /** La navegación que llega es un cambio de la interfaz: el foco se queda donde está. */
  enSitio?: boolean
  /** Diálogo abierto en esta entrada (id de lo que muestra). Al salir de ella tampoco se mueve el foco. */
  dialogo?: string
  /** Id de lo que abrió el diálogo: a ello vuelve el foco. */
  desde?: string
}

type Ubicacion = { pathname: string; search: string; state: unknown }

const estadoDe = (u: Ubicacion) => (u.state ?? {}) as EstadoInterfaz

/** ¿El paso de `antes` a `ahora` es solo de la interfaz? La misma página, y marcado como tal o al cerrar un diálogo. */
export function esCambioDeInterfaz(antes: Ubicacion, ahora: Ubicacion): boolean {
  if (antes.pathname !== ahora.pathname) return false
  if (estadoDe(ahora).enSitio) return true
  return Boolean(estadoDe(antes).dialogo) && antes.search === ahora.search
}
