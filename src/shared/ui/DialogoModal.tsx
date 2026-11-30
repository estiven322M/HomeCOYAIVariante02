import { useLayoutEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from 'react'

const ENFOCABLES = 'a[href], button, audio[controls], summary, [tabindex]:not([tabindex="-1"])'

/** Lo que Tab alcanza dentro del diálogo: de un desplegable cerrado, solo su `summary`. */
const alcanzables = (dialogo: HTMLElement) =>
  [...dialogo.querySelectorAll<HTMLElement>(ENFOCABLES)].filter(
    (el) => el.tagName === 'SUMMARY' || !el.closest('details:not([open])'),
  )

type Props = Omit<ComponentProps<'dialog'>, 'ref' | 'children' | 'onCancel' | 'onClose'> & {
  /** La misma función para los botones de dentro (ver `useCierreUnico`). El historial lo lleva quien lo usa. */
  onCerrar: () => void
  focoInicial: RefObject<HTMLElement | null>
  /** Color (CSS) del hueco de la barra de desplazamiento mientras está abierto: el que se vea junto a él. */
  fondo: string
  /** Un clic en el fondo, fuera del diálogo, también lo cierra. */
  cerrarAlPulsarFuera?: boolean
  children: ReactNode
}

/** Cada apertura de un diálogo se cierra una sola vez, aunque lleguen «cancel» y «close». */
export function useCierreUnico(onCerrar: () => void) {
  const cerrando = useRef(false)
  return () => {
    if (cerrando.current) return
    cerrando.current = true
    onCerrar()
  }
}

/**
 * Diálogo modal nativo (aria-modal, foco atrapado, Esc) que se abre al montarse y bloquea el desplazamiento de la
 * página. No tiene animaciones. Lo comparten el visor de la Galería y las fichas de Proyectos.
 */
export function DialogoModal({
  onCerrar,
  focoInicial,
  fondo,
  cerrarAlPulsarFuera = false,
  onKeyDown,
  children,
  ...resto
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  /** El clic cuenta como «fuera» solo si también empezó fuera (no al soltar una selección de texto). */
  const pulsadoFuera = useRef(false)

  // Efecto de maquetación: al cerrar, el bloqueo se quita antes de que React Router restaure el desplazamiento.
  useLayoutEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.showModal()
    focoInicial.current?.focus()
    const { style } = document.documentElement
    const antes = {
      overflow: style.overflow,
      scrollbarGutter: style.scrollbarGutter,
      backgroundColor: style.backgroundColor,
    }
    style.overflow = 'hidden'
    style.scrollbarGutter = 'stable' // sin la barra, la página cambiaría de ancho y se recolocaría
    style.backgroundColor = fondo
    return () => {
      Object.assign(style, antes)
    }
  }, [focoInicial, fondo])

  return (
    // El clic en el fondo es un atajo para el ratón y el dedo: con teclado están Esc y el botón de cerrar.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      {...resto}
      ref={dialogo}
      aria-modal="true"
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.key !== 'Tab') return
        // El diálogo modal ya deja inerte la página; el ciclo evita además que Tab salga a la barra del navegador.
        const lista = alcanzables(e.currentTarget)
        const primero = lista[0]
        const ultimo = lista.at(-1)
        if (document.activeElement === (e.shiftKey ? primero : ultimo)) {
          e.preventDefault()
          ;(e.shiftKey ? ultimo : primero)?.focus()
        }
      }}
      onPointerDown={(e) => {
        pulsadoFuera.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (cerrarAlPulsarFuera && pulsadoFuera.current && e.target === e.currentTarget) onCerrar()
      }}
      onCancel={(e) => {
        e.preventDefault()
        onCerrar()
      }}
      // Si el navegador cierra el diálogo sin preguntar (gesto «Atrás» en Android), el historial se ajusta igual.
      onClose={onCerrar}
    >
      {children}
    </dialog>
  )
}
