import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useLang } from '@/shared/i18n'
import { saveDataOrSlow } from '@/shared/lib/network'
import { metaDe, type FotoPublicada } from '@/features/galeria/fotos'
import { useDeslizar } from '@/features/galeria/useDeslizar'

const BOTON =
  'inline-flex cursor-pointer items-center justify-center border border-calido/40 bg-calido/5 text-calido hover:border-calido hover:bg-calido/10'
/** En móvil, en la barra inferior; desde md, redondos a media altura. */
const FLECHA = `${BOTON} h-14 w-16 shrink-0 md:absolute md:top-1/2 md:size-14 md:-translate-y-1/2 md:rounded-full`

function Icono({ trazo }: { trazo: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d={trazo} />
    </svg>
  )
}

/**
 * Visor de fotos: diálogo modal nativo (aria-modal, foco atrapado, Esc) que recorre en círculo las fotos del filtro,
 * con ← →, botones o deslizando. No tiene animaciones. El historial lo lleva `useVisor`: `onCerrar` retrocede.
 */
export function Visor({
  fotos,
  foto,
  onCambiar,
  onCerrar,
}: {
  fotos: readonly FotoPublicada[]
  foto: FotoPublicada
  onCambiar: (id: string) => void
  onCerrar: () => void
}) {
  const { t } = useLang()
  const c = t.galeria.visor
  const dialogo = useRef<HTMLDialogElement>(null)
  const botonCerrar = useRef<HTMLButtonElement>(null)
  /** Cada apertura se cierra una sola vez, aunque lleguen «cancel» y «close». */
  const cerrando = useRef(false)
  /** La foto se anuncia al cambiar; al abrir ya la anuncia el diálogo. */
  const [cambiada, setCambiada] = useState(false)

  const total = fotos.length
  const indice = fotos.findIndex((f) => f.id === foto.id)
  const vecina = (paso: number) => fotos[(indice + paso + total) % total]!
  const mover = (paso: 1 | -1) => {
    if (total < 2) return
    setCambiada(true)
    onCambiar(vecina(paso).id)
  }
  const cerrar = () => {
    if (cerrando.current) return
    cerrando.current = true
    onCerrar()
  }
  const deslizar = useDeslizar(mover)
  const posicion = c.posicion.replace('{n}', String(indice + 1)).replace('{total}', String(total))

  // Efecto de maquetación: al cerrar, el bloqueo se quita antes de que React Router restaure el desplazamiento.
  useLayoutEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.showModal()
    botonCerrar.current?.focus()
    const { style } = document.documentElement
    const antes = {
      overflow: style.overflow,
      scrollbarGutter: style.scrollbarGutter,
      backgroundColor: style.backgroundColor,
    }
    style.overflow = 'hidden'
    style.scrollbarGutter = 'stable' // sin la barra, la cuadrícula cambiaría de ancho y se recolocaría
    style.backgroundColor = 'var(--color-huito)' // el hueco reservado para la barra, del color del visor
    return () => {
      Object.assign(style, antes)
    }
  }, [])

  const anteriorSrc = total > 1 ? vecina(-1).grande.src : undefined
  const siguienteSrc = total > 1 ? vecina(1).grande.src : undefined
  useEffect(() => {
    if (saveDataOrSlow()) return
    for (const src of new Set([anteriorSrc, siguienteSrc])) {
      if (src) new Image().src = src
    }
  }, [anteriorSrc, siguienteSrc])

  const alPulsar = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      mover(e.key === 'ArrowLeft' ? -1 : 1)
    } else if (e.key === 'Tab') {
      // El diálogo modal ya deja inerte la página; el ciclo evita además que Tab salga a la barra del navegador.
      const enfocables = [...e.currentTarget.querySelectorAll<HTMLElement>('button')]
      const primero = enfocables[0]
      const ultimo = enfocables.at(-1)
      const borde = e.shiftKey ? primero : ultimo
      if (document.activeElement === borde) {
        e.preventDefault()
        ;(e.shiftKey ? ultimo : primero)?.focus()
      }
    }
  }

  return (
    <dialog
      ref={dialogo}
      aria-modal="true"
      aria-label={c.nombre}
      onKeyDown={alPulsar}
      onCancel={(e) => {
        e.preventDefault()
        cerrar()
      }}
      // Si el navegador cierra el diálogo sin preguntar (gesto «Atrás» en Android), el historial se ajusta igual.
      onClose={cerrar}
      className="sobre-huito fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden border-0 bg-huito p-0 text-calido open:flex"
    >
      <div className="flex min-h-16 items-center justify-between gap-4 px-5 pt-[env(safe-area-inset-top)] md:min-h-22 md:px-8 short:min-h-14">
        <p className="text-ui tracking-wide text-calido/85">{posicion}</p>
        {total > 1 && <p className="text-[0.8125rem] text-calido/70 md:hidden">{c.ayudaTactil}</p>}
      </div>

      {/* El gesto de deslizar tiene alternativa: los botones y las flechas del teclado. */}
      <div {...deslizar} className="relative min-h-0 flex-1 md:mx-28">
        <img
          key={foto.id}
          src={foto.grande.src}
          width={foto.grande.ancho}
          height={foto.grande.alto}
          alt={foto.alt}
          draggable={false}
          decoding="async"
          // Centrada y contenida; nunca por encima de su tamaño natural.
          className="absolute inset-0 m-auto h-auto max-h-full w-auto max-w-full select-none"
        />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-5 py-5 md:min-h-30 md:px-30 md:pb-8 short:min-h-0 short:py-2">
        <div className="max-w-2xl">
          {foto.pie && <p className="font-serif text-lead-sm font-light leading-[1.3]">{foto.pie}</p>}
          <p className="mt-1.5 text-ui text-calido/75">{metaDe(foto, t.galeria.filtros.temas[foto.tema])}</p>
        </div>
        {total > 1 && <p className="text-[0.8125rem] text-calido/70 max-md:hidden short:hidden">{c.ayudaTeclado}</p>}
      </div>

      <div className="flex gap-2.5 border-t border-calido/15 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 md:contents">
        {total > 1 && (
          <button type="button" aria-label={c.anterior} onClick={() => mover(-1)} className={`${FLECHA} md:left-8`}>
            <Icono trazo="M15 5l-7 7 7 7" />
          </button>
        )}
        <button
          ref={botonCerrar}
          type="button"
          onClick={cerrar}
          className={`${BOTON} h-14 flex-1 gap-2.5 px-6 text-ui font-medium md:absolute md:right-8 md:top-5 md:h-12 md:flex-none short:top-1`}
        >
          <Icono trazo="M6 6l12 12M18 6L6 18" />
          {c.cerrar}
        </button>
        {total > 1 && (
          <button type="button" aria-label={c.siguiente} onClick={() => mover(1)} className={`${FLECHA} md:right-8`}>
            <Icono trazo="M9 5l7 7-7 7" />
          </button>
        )}
      </div>

      <p role="status" className="sr-only">
        {cambiada ? `${posicion}. ${foto.alt}` : ''}
      </p>
    </dialog>
  )
}
