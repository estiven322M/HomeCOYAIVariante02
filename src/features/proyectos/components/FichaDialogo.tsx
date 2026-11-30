import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { Ficha } from '@/content/es/proyectos'
import { useLang } from '@/shared/i18n'
import { DialogoModal, useCierreUnico } from '@/shared/ui/DialogoModal'
import { PlusMinus } from '@/shared/ui/Disclosure'
import { sinCortarRangos } from './rangos'

const BOTON =
  'inline-flex min-h-12 w-full items-center justify-center gap-3 px-5 py-2 text-center text-sm tracking-wide'

/**
 * Enlace a un documento externo, en pestaña nueva (el nombre accesible lo dice). `aviso` («in Spanish») va junto al
 * botón y lo describe.
 */
function Documento({ href, texto, aviso, estilo }: { href: string; texto: string; aviso?: string; estilo: string }) {
  const avisoId = useId()
  const { nuevaPestana } = useLang().t.proyectos.fichas
  return (
    <div className="flex-1">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-describedby={aviso ? avisoId : undefined}
        className={`${BOTON} ${estilo} transition-colors motion-reduce:transition-none`}
      >
        {texto}
        <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 flex-none" fill="none" stroke="currentColor">
          <path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7 9" strokeWidth="1.5" />
        </svg>
        <span className="sr-only">, {nuevaPestana}</span>
      </a>
      {aviso && (
        <p id={avisoId} className="mt-1.5 text-center text-caption text-huito/78">
          {aviso}
        </p>
      )}
    </div>
  )
}

/**
 * La ficha de una referencia del marco de protección: en escritorio, una ventana centrada de 640 px; en móvil, una hoja
 * inferior casi a pantalla completa con «Cerrar» abajo, al alcance del pulgar. El audio no se descarga hasta que se
 * pide y se pausa al cerrar. El historial lo lleva `useDialogoEnHistorial`: `onCerrar` retrocede.
 */
export function FichaDialogo({ titulo, ficha, onCerrar }: { titulo: string; ficha: Ficha; onCerrar: () => void }) {
  const c = useLang().t.proyectos.fichas
  const tituloId = useId()
  const botonCerrar = useRef<HTMLButtonElement>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const [abierta, setAbierta] = useState(false)
  const cerrar = useCierreUnico(onCerrar)

  // Al desmontarse (se cierre como se cierre: botón, Esc, fondo o «Atrás») el audio se detiene.
  useLayoutEffect(() => {
    const a = audio.current
    return () => a?.pause()
  }, [])

  const aviso = (enEspanol?: boolean) => (enEspanol ? c.enEspanol : undefined)

  return (
    <DialogoModal
      onCerrar={cerrar}
      focoInicial={botonCerrar}
      fondo="color-mix(in srgb, var(--color-huito) 70%, var(--color-arena))"
      cerrarAlPulsarFuera
      aria-labelledby={tituloId}
      className="fixed inset-0 mx-0 mb-0 mt-auto h-[calc(100dvh-2.5rem)] max-h-none w-full max-w-none flex-col overflow-hidden border-0 border-t-4 border-ocre bg-arena-clara p-0 text-huito backdrop:bg-huito/70 open:flex sm:m-auto sm:h-fit sm:max-h-[calc(100dvh-4rem)] sm:w-160 sm:max-w-[calc(100%-2rem)] short:h-dvh short:sm:max-h-dvh [&_:focus-visible]:outline-huito"
    >
      {/* Barra fija, fuera de lo que se desplaza. Primero en el DOM (recibe el foco al abrir); en móvil se ve abajo. */}
      <div className="order-last flex-none border-t border-huito/15 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:order-none sm:flex sm:items-center sm:justify-between sm:border-0 sm:pb-2 sm:pl-10 sm:pr-4 sm:pt-4">
        <div aria-hidden className="rombos-separador w-20 opacity-100 max-sm:hidden" />
        <button
          ref={botonCerrar}
          type="button"
          onClick={cerrar}
          className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 border border-huito/35 px-5 text-ui font-medium hover:border-huito hover:bg-huito/5 sm:min-h-11 sm:w-auto sm:px-4"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor">
            <path d="M6 6l12 12M18 6L6 18" strokeWidth="1.75" />
          </svg>
          {c.cerrar}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-6 sm:px-10 sm:pb-10 sm:pt-2">
        <div aria-hidden className="rombos-separador mb-5 w-20 opacity-100 sm:hidden" />
        <h2 id={tituloId} className="font-serif text-heading font-light sm:text-list-title">
          {sinCortarRangos(titulo)}
        </h2>
        <p className="mt-3 text-ui text-huito/78">{sinCortarRangos(ficha.linea)}</p>
        <p className="mt-5 text-body">{sinCortarRangos(ficha.resumen)}</p>

        <div className="mt-6 border-t border-huito/15 pt-5">
          {/* Solo voz, sin imagen: la alternativa textual es la transcripción de abajo (WCAG 1.2.1), no una pista. */}
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio
            ref={audio}
            controls
            preload="none"
            src={ficha.audio}
            aria-label={c.audio.replace('{titulo}', titulo)}
            className="w-full"
          />
          <p className="mt-2 text-caption text-huito/78">{c.notaVoz}</p>
        </div>

        <details className="mt-3 border-y border-huito/15" onToggle={(e) => setAbierta(e.currentTarget.open)}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-ui font-medium [&::-webkit-details-marker]:hidden">
            {c.transcripcion}
            <span aria-hidden>
              <PlusMinus open={abierta} />
            </span>
          </summary>
          <p className="pb-5 pt-1 text-body-sm">{ficha.transcripcion}</p>
        </details>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start">
          <Documento
            href={ficha.pdf.href}
            texto={ficha.pdf.texto ?? c.leerPdf}
            aviso={aviso(ficha.pdf.enEspanol)}
            estilo="bg-huito text-arena-clara hover:bg-chagra"
          />
          {ficha.fuente && (
            <Documento
              href={ficha.fuente.href}
              texto={c.fuente}
              aviso={aviso(ficha.fuente.enEspanol)}
              estilo="border border-huito/35 hover:border-huito hover:bg-huito/5"
            />
          )}
        </div>
      </div>
    </DialogoModal>
  )
}
