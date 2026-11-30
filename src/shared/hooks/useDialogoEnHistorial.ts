import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useHydrated } from '@/shared/hooks/useHydrated'
import type { EstadoInterfaz } from '@/shared/lib/navegacion'

/**
 * Qué elemento muestra un diálogo, guardado en el historial (sin URL propia): abrir AÑADE una entrada, cambiar de
 * elemento la reemplaza y cerrar retrocede. Así el «Atrás» del sistema cierra el diálogo sin salir de la página, y
 * «Adelante» lo reabre. Al cerrarse, el foco vuelve a lo que lo abrió (`origenDe`), aunque se haya cambiado de
 * elemento.
 */
export function useDialogoEnHistorial<T extends { id: string }>(
  elementos: readonly T[],
  origenDe: (id: string) => HTMLElement | null | undefined,
) {
  const hydrated = useHydrated()
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const estado = (hydrated ? (state ?? {}) : {}) as EstadoInterfaz
  const abierto = elementos.find((e) => e.id === estado.dialogo)

  // Sin ancla: React Router desplazaría la página hasta ella (ver shared/lib/navegacion.ts).
  const ir = (dialogo: string, desde: string, replace: boolean) => {
    const nuevo: EstadoInterfaz = { enSitio: true, dialogo, desde }
    void navigate({ pathname, search }, { replace, preventScrollReset: true, state: nuevo })
  }

  const origen = abierto ? (estado.desde ?? abierto.id) : undefined
  const anterior = useRef(origen)
  useEffect(() => {
    const desde = anterior.current
    anterior.current = origen
    if (!desde || origen) return
    origenDe(desde)?.focus({ preventScroll: true })
  }, [origen, origenDe])

  return {
    abierto,
    abrir: (id: string) => ir(id, id, false),
    cambiar: (id: string) => ir(id, origen ?? id, true),
    cerrar: () => void navigate(-1),
  }
}
