import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { esCambioDeInterfaz } from '@/shared/lib/navegacion'

/**
 * Accesibilidad al navegar dentro del sitio (el navegador no recarga la página, así que no mueve el foco solo):
 * el foco pasa al <h1> de la nueva página —los lectores de pantalla lo anuncian— o, si la URL trae #ancla, a
 * ese elemento. El desplazamiento lo hace ScrollRestoration (arriba, o hasta el ancla); aquí nunca se desplaza
 * (`preventScroll`), para no pelear con él ni con `preventScrollReset` del selector de idioma.
 * No actúa en la carga inicial (ahí el navegador ya se encarga) ni en los cambios que son solo de la interfaz de la
 * página (filtros en la URL, visor de fotos): ver `shared/lib/navegacion.ts`.
 */
export function FocusOnNavigate() {
  const location = useLocation()
  const previous = useRef(location)

  useEffect(() => {
    const before = previous.current
    previous.current = location
    if (before.key === location.key || esCambioDeInterfaz(before, location)) return
    const { hash } = location
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    const el = target ?? document.querySelector<HTMLElement>('#contenido h1')
    if (!el) return
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    el.style.outline = 'none'
    el.focus({ preventScroll: true })
  }, [location])

  return null
}
