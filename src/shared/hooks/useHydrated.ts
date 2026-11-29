import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * `false` en el HTML prerenderizado y en el primer render del cliente (para que coincidan); `true` después de hidratar.
 * En una navegación dentro del sitio es `true` desde el primer render. Úsalo para lo que el servidor no conoce:
 * los parámetros y el ancla de la URL.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
