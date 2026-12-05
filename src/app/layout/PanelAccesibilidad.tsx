import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { cambiar, restablecer, useAccesibilidad } from '@/shared/a11y/store'
import type { Preferencias, Texto } from '@/shared/a11y/preferencias'
import { useDialogoEnHistorial } from '@/shared/hooks/useDialogoEnHistorial'
import { useHydrated } from '@/shared/hooks/useHydrated'
import { useLang } from '@/shared/i18n'
import { Diamond } from '@/shared/ui/Diamond'
import { DialogoModal } from '@/shared/ui/DialogoModal'

/** Desde aquí el panel es lateral y no modal (la página se ve al lado); por debajo, una hoja modal. */
const LATERAL = '(min-width: 48rem)'
/** Entrada del historial del panel (como las fichas y el visor): «Atrás» lo cierra. */
const PANEL = [{ id: 'accesibilidad' }] as const

type Textos = ReturnType<typeof useLang>['t']['common']['a11y']

function Icono({ d, className = 'size-5' }: { d: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {d}
    </svg>
  )
}

const ICONOS = {
  persona: (
    <>
      <circle cx="12" cy="12" r="10.5" strokeWidth="1.5" />
      <circle cx="12" cy="6.6" r="1.7" fill="currentColor" stroke="none" />
      <path d="M6.5 9.3l5.5 1.2 5.5-1.2M12 10.5v3.8M12 14.3l-2.6 4.6M12 14.3l2.6 4.6" />
    </>
  ),
  cerrar: <path d="M5 5l14 14M19 5L5 19" />,
  negrita: <path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z" strokeWidth="2.2" />,
  contraste: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </>
  ),
  enlaces: (
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  ),
  titulos: <path d="M4 5v14M12 5v14M4 12h8M16 9l3-2v12" />,
  guia: <path d="M4 6h16M4 10h16M4 14h16M4 18h10" />,
  pausa: <path d="M8 5v14M16 5v14" strokeWidth="2.4" />,
  restablecer: <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />,
}

/** Rótulo de sección: rombo ocre y versalitas achiote (como el resto del sitio). */
function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2.5 text-caption font-medium uppercase tracking-[0.2em] text-achiote">
        <Diamond className="size-[7px] bg-ocre" />
        {titulo}
      </h3>
      {children}
    </section>
  )
}

/** Celdas que se apilan cuando no caben: nunca desplazamiento horizontal, tampoco con «Muy grande». */
const REJILLA = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-x-3 gap-y-3'

const CHECK = (
  <svg aria-hidden viewBox="0 0 10 10" className="size-3 shrink-0">
    <path d="M1.5 5.2l2.2 2.2 4.8-5" fill="none" stroke="var(--color-ocre)" strokeWidth="2" />
  </svg>
)

/**
 * Grupo de botones excluyentes (`radiogroup`): Tab entra en el elegido y las flechas mueven y eligen, como en un grupo
 * de radios nativo. Los rótulos pueden partir línea: así no hay desplazamiento horizontal.
 */
function Segmentos<V extends string>({
  rotulo,
  opciones,
  valor,
  onCambiar,
}: {
  rotulo: string
  opciones: readonly { valor: V; etiqueta: string }[]
  valor: V
  onCambiar: (v: V) => void
}) {
  const id = useId()
  const grupo = useRef<HTMLDivElement>(null)
  const mover = (e: KeyboardEvent, i: number) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!paso) return
    e.preventDefault()
    const j = (i + paso + opciones.length) % opciones.length
    onCambiar(opciones[j]!.valor)
    grupo.current?.querySelectorAll<HTMLElement>('[role="radio"]')[j]?.focus()
  }
  return (
    <div className="min-w-0">
      <p id={id} className="mb-2 text-[0.8125rem] font-medium">
        {rotulo}
      </p>
      <div ref={grupo} role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-1.5">
        {opciones.map((o, i) => {
          const elegido = o.valor === valor
          return (
            <button
              key={o.valor}
              type="button"
              role="radio"
              aria-checked={elegido}
              tabIndex={elegido ? 0 : -1}
              onClick={() => onCambiar(o.valor)}
              onKeyDown={(e) => mover(e, i)}
              className={`inline-flex min-h-11 min-w-min flex-1 items-center justify-center gap-1.5 px-2 py-1.5 text-center text-[0.8125rem] leading-tight ${
                elegido
                  ? 'border-2 border-huito bg-huito font-medium text-calido'
                  : 'border border-huito/30 bg-[#fffdf8] text-huito hover:border-huito'
              }`}
            >
              {elegido && CHECK}
              {o.etiqueta}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Interruptor (`switch`) en forma de tarjeta: icono, nombre y su estado. El estado no forma parte del nombre. */
function Tarjeta({
  icono,
  nombre,
  activo,
  estado,
  onCambiar,
}: {
  icono: ReactNode
  nombre: string
  activo: boolean
  estado: string
  onCambiar: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={onCambiar}
      className={`flex min-h-[5.25rem] w-full min-w-0 flex-col items-start gap-2.5 px-3.5 py-3 text-left ${
        activo
          ? 'border-2 border-huito bg-huito text-calido'
          : 'border border-huito/30 bg-[#fffdf8] text-huito hover:border-huito'
      }`}
    >
      <span className="flex items-center gap-3 text-body-sm font-medium leading-snug">
        <Icono d={icono} />
        <span className="min-w-0">{nombre}</span>
      </span>
      <span aria-hidden className="flex items-center gap-2 text-[0.8125rem]">
        {activo ? (
          <svg viewBox="0 0 16 16" className="size-4 shrink-0">
            <path d="M8 .8 15.2 8 8 15.2.8 8Z" fill="var(--color-ocre)" />
            <path d="M4.8 8.2l2.2 2.2 4.2-4.6" fill="none" stroke="var(--color-huito)" strokeWidth="1.8" />
          </svg>
        ) : (
          <span className="block size-4 shrink-0 rounded-full border border-huito/60" />
        )}
        {estado}
      </span>
    </button>
  )
}

/** Contenido del panel: las opciones y el pie con el contador y «Restablecer». */
function Opciones({ a, movil, onCerrar }: { a: Textos; movil: boolean; onCerrar: () => void }) {
  const { prefs, entorno, activos } = useAccesibilidad()
  const si = (k: keyof Preferencias) => () => cambiar({ [k]: !prefs[k] })
  const estado = (activo: boolean) => (activo ? a.activado : a.desactivado)
  const contraste = prefs.contraste ?? entorno.contrasteSistema
  const siNo = [
    { valor: 'no', etiqueta: a.normal },
    { valor: 'si', etiqueta: a.amplio },
  ] as const
  const resumen = activos === 0 ? a.ninguno : activos === 1 ? a.uno : a.varios.replace('{n}', String(activos))

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pb-6 pt-5 md:px-6">
        <Seccion titulo={a.secciones.texto}>
          <Segmentos<Texto>
            rotulo={a.tamano}
            opciones={(['normal', 'grande', 'muy-grande'] as const).map((v) => ({ valor: v, etiqueta: a.tamanos[v] }))}
            valor={prefs.texto}
            onCambiar={(texto) => cambiar({ texto })}
          />
          <div className={REJILLA}>
            <Segmentos
              rotulo={a.interlineado}
              opciones={siNo}
              valor={prefs.interlineado ? 'si' : 'no'}
              onCambiar={(v) => cambiar({ interlineado: v === 'si' })}
            />
            <Segmentos
              rotulo={a.interletrado}
              opciones={siNo}
              valor={prefs.interletrado ? 'si' : 'no'}
              onCambiar={(v) => cambiar({ interletrado: v === 'si' })}
            />
          </div>
          <Tarjeta
            icono={ICONOS.negrita}
            nombre={a.negrita}
            activo={prefs.negrita}
            estado={estado(prefs.negrita)}
            onCambiar={si('negrita')}
          />
        </Seccion>

        <Seccion titulo={a.secciones.color}>
          <div className={REJILLA}>
            <Tarjeta
              icono={ICONOS.contraste}
              nombre={a.contraste}
              activo={contraste}
              estado={
                contraste && prefs.contraste === null ? `${a.activado} · ${a.contrasteSistema}` : estado(contraste)
              }
              onCambiar={() => cambiar({ contraste: !contraste })}
            />
          </div>
          <Segmentos
            rotulo={a.saturacion}
            opciones={[
              { valor: 'no', etiqueta: a.normal },
              { valor: 'si', etiqueta: a.baja },
            ]}
            valor={prefs.saturacion ? 'si' : 'no'}
            onCambiar={(v) => cambiar({ saturacion: v === 'si' })}
          />
        </Seccion>

        <Seccion titulo={a.secciones.lectura}>
          <div className={REJILLA}>
            <Tarjeta
              icono={ICONOS.enlaces}
              nombre={a.enlaces}
              activo={prefs.enlaces}
              estado={estado(prefs.enlaces)}
              onCambiar={si('enlaces')}
            />
            <Tarjeta
              icono={ICONOS.titulos}
              nombre={a.titulos}
              activo={prefs.titulos}
              estado={estado(prefs.titulos)}
              onCambiar={si('titulos')}
            />
            {/* Solo con ratón o lápiz: en táctil no se ofrece. */}
            {entorno.punteroFino && (
              <Tarjeta
                icono={ICONOS.guia}
                nombre={a.guia}
                activo={prefs.guia}
                estado={estado(prefs.guia)}
                onCambiar={si('guia')}
              />
            )}
            <Tarjeta
              icono={ICONOS.pausa}
              nombre={a.pausa}
              activo={prefs.pausa}
              estado={estado(prefs.pausa)}
              onCambiar={si('pausa')}
            />
          </div>
        </Seccion>
      </div>

      <div className="flex flex-none flex-col gap-3 border-t border-huito/15 px-5 pb-5 pt-4 md:px-6">
        <p role="status" className="text-ui text-huito/85">
          {resumen}
        </p>
        <button
          type="button"
          onClick={restablecer}
          className="inline-flex min-h-12 items-center justify-center gap-2.5 border border-huito px-4 text-body-sm hover:bg-huito/5"
        >
          <Icono d={ICONOS.restablecer} className="size-[1.125rem]" />
          {a.restablecer}
        </button>
        {movil && (
          <button
            type="button"
            onClick={onCerrar}
            className="inline-flex min-h-12 items-center justify-center gap-2.5 bg-huito px-4 text-body-sm font-medium text-calido"
          >
            <Icono d={ICONOS.cerrar} className="size-4" />
            {a.cerrar}
          </button>
        )}
      </div>
    </>
  )
}

/** Encabezado del panel. El foco entra por el título (no por un control: así no se activa nada sin querer). */
function Encabezado({
  a,
  movil,
  tituloId,
  titulo,
  onCerrar,
}: {
  a: Textos
  movil: boolean
  tituloId: string
  titulo: RefObject<HTMLHeadingElement | null>
  onCerrar: () => void
}) {
  return (
    <div className="flex flex-none items-start gap-4 border-b border-huito/15 px-5 pb-4 pt-5 md:px-6 md:pb-[1.125rem] md:pt-6">
      <span
        aria-hidden
        className="hidden size-11 flex-none min-[25rem]:inline-flex items-center justify-center rounded-full bg-huito text-calido"
      >
        <Icono d={ICONOS.persona} className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h2
          ref={titulo}
          id={tituloId}
          tabIndex={-1}
          className="font-serif text-[min(1.625rem,6.5vw)] font-normal leading-[1.1] outline-none [hyphens:auto]"
        >
          {a.titulo}
        </h2>
        <p className="mt-1 text-ui text-huito/85">{a.subtitulo}</p>
      </div>
      <button
        type="button"
        onClick={onCerrar}
        aria-label={movil ? a.cerrarAria : undefined}
        className="inline-flex min-h-11 min-w-11 flex-none items-center justify-center gap-1.5 border border-huito/35 px-3 text-[0.8125rem] hover:border-huito"
      >
        <Icono d={ICONOS.cerrar} className="size-3.5" />
        {!movil && a.cerrar}
      </button>
    </div>
  )
}

// Las palabras del panel no se parten (el sitio sí puede partirlas con texto grande): los grupos pasan a dos líneas.
const CLASES_PANEL =
  'flex-col border-0 open:flex overflow-hidden bg-calido p-0 text-huito [hyphens:manual] [overflow-wrap:break-word]'

/**
 * Panel de accesibilidad: pestaña fija en el borde derecho, abajo, y el panel. Desde md es un diálogo NO modal a la
 * derecha (la página sigue visible y usable para ver los cambios); en móvil, una hoja inferior modal. En los dos: foco
 * al título al abrir, Esc cierra, el foco vuelve a la pestaña y «Atrás» del sistema cierra (entrada en el historial,
 * como las fichas). Solo existe tras hidratar: sin JavaScript no habría nada que lo hiciera funcionar.
 */
export function PanelAccesibilidad() {
  const { t } = useLang()
  const a = t.common.a11y
  const hidratado = useHydrated()
  const { activos } = useAccesibilidad()
  const boton = useRef<HTMLButtonElement>(null)
  const origen = useCallback(() => boton.current, [])
  const { abierto, abrir, cerrar } = useDialogoEnHistorial(PANEL, origen)
  // Se decide al abrir: un cambio de ancho con el panel abierto no lo transforma.
  const [movil, setMovil] = useState(false)
  const tituloId = useId()
  const titulo = useRef<HTMLHeadingElement>(null)

  if (!hidratado) return null

  const nombreBoton =
    activos === 0 ? a.abrir : activos === 1 ? a.abrirConUnAjuste : a.abrirConAjustes.replace('{n}', String(activos))

  return (
    <>
      <button
        ref={boton}
        type="button"
        data-a11y-boton=""
        aria-label={nombreBoton}
        aria-expanded={Boolean(abierto)}
        aria-haspopup="dialog"
        onClick={() => {
          if (abierto) return cerrar()
          setMovil(!window.matchMedia(LATERAL).matches)
          abrir('accesibilidad')
        }}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-0 z-[25] inline-flex h-14 w-[3.25rem] items-center justify-center rounded-l-xl border-2 border-r-0 border-calido bg-huito text-calido shadow-[0_4px_14px_rgba(0,0,0,0.25)] hover:bg-[#2a3147] md:bottom-6 md:h-16 md:w-14"
      >
        <Icono d={ICONOS.persona} className="size-7" />
        {activos > 0 && (
          <span
            aria-hidden
            className="absolute -left-2 -top-2 inline-flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-full border-2 border-huito bg-ocre px-1 text-caption font-medium leading-none text-huito"
          >
            {activos}
          </span>
        )}
      </button>

      {abierto &&
        (movil ? (
          <DialogoModal
            data-a11y-panel=""
            aria-labelledby={tituloId}
            onCerrar={cerrar}
            focoInicial={titulo}
            fondo="var(--color-huito)"
            cerrarAlPulsarFuera
            className={`${CLASES_PANEL} fixed inset-x-0 bottom-0 top-auto m-0 h-[calc(100dvh-3.5rem)] max-h-none w-full max-w-none rounded-t-2xl backdrop:bg-huito/60`}
          >
            <Encabezado a={a} movil tituloId={tituloId} titulo={titulo} onCerrar={cerrar} />
            <Opciones a={a} movil onCerrar={cerrar} />
          </DialogoModal>
        ) : (
          <PanelLateral tituloId={tituloId} titulo={titulo} onCerrar={cerrar}>
            <Encabezado a={a} movil={false} tituloId={tituloId} titulo={titulo} onCerrar={cerrar} />
            <Opciones a={a} movil={false} onCerrar={cerrar} />
          </PanelLateral>
        ))}
    </>
  )
}

/** Diálogo no modal (`show()`): sin fondo ni bloqueo; Esc lo cierra mientras el foco esté dentro. */
function PanelLateral({
  tituloId,
  titulo,
  onCerrar,
  children,
}: {
  tituloId: string
  titulo: RefObject<HTMLHeadingElement | null>
  onCerrar: () => void
  children: ReactNode
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = dialogo.current
    if (d && !d.open) d.show()
    titulo.current?.focus()
  }, [titulo])
  return (
    <dialog
      ref={dialogo}
      data-a11y-panel=""
      aria-labelledby={tituloId}
      aria-modal="false"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          onCerrar()
        }
      }}
      className={`${CLASES_PANEL} fixed inset-y-0 left-auto right-0 z-[60] m-0 h-dvh max-h-none w-[min(27.5rem,100vw-3rem)] max-w-none border-l border-huito/20 shadow-[-12px_0_40px_rgba(28,34,51,0.18)]`}
    >
      {children}
    </dialog>
  )
}
