import { useEffect, useRef, type RefObject } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useHydrated } from '@/shared/hooks/useHydrated'
import type { EstadoInterfaz } from '@/shared/lib/navegacion'
import type { FotoPublicada } from '@/features/galeria/fotos'

/**
 * Qué foto muestra el visor, guardado en el historial (sin URL propia): abrir AÑADE una entrada, cambiar de foto la
 * reemplaza y cerrar retrocede. Así el «Atrás» del sistema cierra el visor sin salir de la página, y «Adelante» lo
 * reabre. Al cerrarse, el foco vuelve a la miniatura que lo abrió (dentro de `raiz`), aunque se haya cambiado de foto.
 */
export function useVisor(fotos: readonly FotoPublicada[], raiz: RefObject<HTMLElement | null>) {
  const hydrated = useHydrated()
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const estado = (hydrated ? (state ?? {}) : {}) as EstadoInterfaz
  const abierta = fotos.find((f) => f.id === estado.visor)

  // Sin ancla: React Router desplazaría la página hasta ella (ver shared/lib/navegacion.ts).
  const ir = (visor: string, desde: string, replace: boolean) => {
    const nuevo: EstadoInterfaz = { enSitio: true, visor, desde }
    void navigate({ pathname, search }, { replace, preventScrollReset: true, state: nuevo })
  }

  const origen = abierta ? (estado.desde ?? abierta.id) : undefined
  const anterior = useRef(origen)
  useEffect(() => {
    const desde = anterior.current
    anterior.current = origen
    if (!desde || origen) return
    raiz.current?.querySelector<HTMLElement>(`[data-foto="${desde}"] a`)?.focus({ preventScroll: true })
  }, [origen, raiz])

  return {
    abierta,
    abrir: (id: string) => ir(id, id, false),
    cambiar: (id: string) => ir(id, origen ?? id, true),
    cerrar: () => void navigate(-1),
  }
}
