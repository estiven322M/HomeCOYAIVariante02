import type { RefObject } from 'react'
import { useDialogoEnHistorial } from '@/shared/hooks/useDialogoEnHistorial'
import type { FotoPublicada } from '@/features/galeria/fotos'

/** Qué foto muestra el visor (ver `useDialogoEnHistorial`). El foco vuelve a la miniatura de `raiz` que lo abrió. */
export function useVisor(fotos: readonly FotoPublicada[], raiz: RefObject<HTMLElement | null>) {
  const { abierto, ...acciones } = useDialogoEnHistorial(fotos, (id) =>
    raiz.current?.querySelector<HTMLElement>(`[data-foto="${id}"] a`),
  )
  return { abierta: abierto, ...acciones }
}
