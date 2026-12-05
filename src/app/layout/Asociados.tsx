import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ASOCIADOS, type Asociado } from '@/content/asociados'
import { useHydrated } from '@/shared/hooks/useHydrated'
import { useLang } from '@/shared/i18n'
import { prefersReducedMotion } from '@/shared/lib/reduced-motion'
import { Diamond } from '@/shared/ui/Diamond'

/** Desde cuántos asociados la franja pasa de fila estática a carrusel. */
export const MIN_CARRUSEL = 5

/** Raya ocre y antetítulo: un <p>, como en el resto del sitio; el <h2> es el título. */
function Antetitulo({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-4 text-caption uppercase tracking-[0.3em] text-achiote">
      <span aria-hidden className="block h-px w-10 bg-ocre" />
      {children}
    </p>
  )
}

/**
 * Un solo enlace por asociado: logo (o su nombre) y «Visitar sitio» juntos. Pestaña nueva sin acceso de vuelta. El
 * nombre accesible sale del contenido, con piezas solo para lectores («:» y «, abre en una pestaña nueva»):
 * «Tao Zen Family: Visitar sitio, abre en una pestaña nueva». Sin aria-label, contiene el texto visible tal cual y en
 * orden (WCAG 2.5.3, control por voz). Con logo, el nombre va oculto junto a la imagen, que lleva alt vacío.
 * `fila`: la variante de un solo asociado (logo de 220 × 64 y el texto al lado desde md).
 */
function EnlaceAsociado({ asociado, fila = false }: { asociado: Asociado; fila?: boolean }) {
  const a = useLang().t.common.asociados
  const { nombre, url, logo } = asociado
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative flex text-huito ${
        fila ? 'flex-col items-start gap-1.5 md:flex-row md:items-center md:gap-6' : 'flex-col gap-1 md:gap-2.5'
      }`}
    >
      <span
        className={`flex items-center justify-center border border-transparent px-3 transition-colors duration-200 group-hover:border-terracota group-hover:bg-[#fbf1e2] group-hover:text-achiote group-focus-visible:border-terracota group-focus-visible:bg-[#fbf1e2] group-focus-visible:text-achiote ${
          // Con un solo asociado, el nombre (sin logo) se alinea con el rótulo: la caja se ajusta al texto y su
          // relleno sale al margen, para que el fondo del hover no lo desplace.
          fila ? (logo ? 'h-16 w-55' : '-mx-3 h-16') : 'h-18 w-full md:h-20'
        }`}
      >
        {logo ? (
          <img
            src={logo.src}
            width={logo.ancho}
            height={logo.alto}
            alt=""
            loading="lazy"
            decoding="async"
            className="max-h-full w-auto max-w-full object-contain py-2"
          />
        ) : null}
        <span
          className={
            logo
              ? 'sr-only'
              : `line-clamp-2 text-center font-serif font-light leading-[1.15] ${fila ? 'text-lead' : 'text-lead-sm'}`
          }
        >
          {nombre}
          <span className="sr-only">:</span>
        </span>
      </span>
      {/* Separa nombre y «Visitar sitio» en el nombre accesible; entre elementos flex no ocupa espacio. */}{' '}
      <span
        className={`inline-flex min-h-11 items-center underline decoration-huito/35 underline-offset-4 transition-colors duration-200 group-hover:decoration-huito ${
          fila ? 'text-body-sm font-medium underline-offset-[5px] md:min-h-0' : 'text-ui md:min-h-7 md:text-[0.8125rem]'
        }`}
      >
        {a.visit}
        <span className="sr-only">, {a.newTab}</span>
        <span aria-hidden>&nbsp;↗</span>
      </span>
    </a>
  )
}

/** Medidas del carrusel: cuántas tarjetas caben, cuántos grupos salen y en cuál está la pista. */
type Medida = { visibles: number; grupos: number; grupo: number; paso: number }

/**
 * Lee la pista ya pintada. `paso` es lo que avanza una tarjeta (ancho + hueco): sale de la distancia entre las dos
 * primeras, así que sigue a los cambios de punto de corte sin duplicar sus valores aquí. El último grupo se alinea al
 * final (el máximo de desplazamiento), que también es el comienzo de una tarjeta y por tanto un punto de imán.
 */
function medir(pista: HTMLElement, n: number): Medida {
  const [primero, segundo] = pista.children as unknown as HTMLElement[]
  const paso = primero && segundo ? segundo.offsetLeft - primero.offsetLeft : 0
  if (paso <= 0) return { visibles: n, grupos: 1, grupo: 0, paso: 0 }
  const visibles = Math.max(1, Math.round(pista.clientWidth / paso))
  const grupos = Math.ceil(n / visibles)
  const max = pista.scrollWidth - pista.clientWidth
  const grupo = pista.scrollLeft >= max - 2 ? grupos - 1 : Math.round(pista.scrollLeft / (visibles * paso))
  return { visibles, grupos, grupo: Math.min(Math.max(grupo, 0), grupos - 1), paso }
}

/** Flecha redonda de 44 px. `aria-disabled` y no `disabled`: en un extremo conserva el foco y no hace nada. */
function Flecha({
  direccion,
  nombre,
  inactiva,
  onClick,
}: {
  direccion: 'ant' | 'sig'
  nombre: string
  inactiva: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={nombre}
      aria-disabled={inactiva}
      onClick={inactiva ? undefined : onClick}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-huito/35 text-huito transition-colors duration-200 ${
        inactiva ? 'cursor-default opacity-40' : 'hover:border-huito hover:bg-huito/5'
      }`}
    >
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16">
        <path
          d={direccion === 'ant' ? 'M10 3L5 8l5 5' : 'M6 3l5 5-5 5'}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
    </button>
  )
}

/**
 * Puntos: uno por grupo. El activo es un rombo ocre con borde achiote (el ocre solo no llega a 3:1 sobre arena clara) y
 * lleva `aria-current`; los demás, un círculo con borde (3,5:1). Botones de 32 px desde md y de 44 en móvil.
 */
function Puntos({
  medida,
  nombre,
  plantilla,
  ir,
}: {
  medida: Medida
  nombre: string
  plantilla: string
  ir: (g: number) => void
}) {
  return (
    <div role="group" aria-label={nombre} className="flex md:gap-1">
      {Array.from({ length: medida.grupos }, (_, g) => (
        <button
          key={g}
          type="button"
          aria-label={plantilla.replace('{n}', String(g + 1)).replace('{total}', String(medida.grupos))}
          aria-current={g === medida.grupo || undefined}
          onClick={() => ir(g)}
          className="inline-flex size-11 items-center justify-center md:size-8"
        >
          {g === medida.grupo ? (
            <svg aria-hidden width="12" height="12" viewBox="0 0 12 12">
              <path d="M6 .5 11.5 6 6 11.5.5 6Z" className="fill-ocre stroke-achiote" strokeWidth="1" />
            </svg>
          ) : (
            <span aria-hidden className="block size-2 rounded-full border border-huito/55" />
          )}
        </button>
      ))}
    </div>
  )
}

/**
 * Carrusel (5 o más asociados): una pista con desplazamiento nativo e imán (`scroll-snap`): se desliza con el dedo, con
 * la rueda o al tabular hasta una tarjeta oculta, y sin JavaScript sigue siendo una lista que se desplaza. Visibles: 2
 * en móvil, 3 desde md y 5 desde lg (lo fija el CSS; `medir` lo lee). Flechas y puntos solo existen tras hidratar y si
 * hay más de un grupo; nunca avanza solo. Con «reducir movimiento», el salto es instantáneo.
 */
function Carrusel({ asociados, tituloId }: { asociados: readonly Asociado[]; tituloId: string }) {
  const a = useLang().t.common.asociados
  const hidratado = useHydrated()
  const pista = useRef<HTMLUListElement>(null)
  const n = asociados.length
  const [medida, setMedida] = useState<Medida>({ visibles: n, grupos: 1, grupo: 0, paso: 0 })

  useEffect(() => {
    const el = pista.current
    if (!el) return
    let cuadro = 0
    const actualizar = () => {
      cancelAnimationFrame(cuadro)
      cuadro = requestAnimationFrame(() => setMedida(medir(el, n)))
    }
    actualizar()
    el.addEventListener('scroll', actualizar, { passive: true })
    const observador = new ResizeObserver(actualizar)
    observador.observe(el)
    return () => {
      cancelAnimationFrame(cuadro)
      el.removeEventListener('scroll', actualizar)
      observador.disconnect()
    }
  }, [n])

  const ir = useCallback(
    (g: number) => {
      const el = pista.current
      if (!el) return
      const m = medir(el, n)
      const destino = Math.min(Math.max(g, 0), m.grupos - 1)
      el.scrollTo({
        left: Math.min(destino * m.visibles * m.paso, el.scrollWidth - el.clientWidth),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      })
      // Sin esperar al evento de desplazamiento: el punto y las flechas responden ya.
      setMedida({ ...m, grupo: destino })
    },
    [n],
  )

  const controles = hidratado && medida.grupos > 1
  const flecha = (direccion: 'ant' | 'sig') => (
    <Flecha
      direccion={direccion}
      nombre={direccion === 'ant' ? a.prev : a.next}
      inactiva={direccion === 'ant' ? medida.grupo === 0 : medida.grupo === medida.grupos - 1}
      onClick={() => ir(medida.grupo + (direccion === 'ant' ? -1 : 1))}
    />
  )
  const puntos = <Puntos medida={medida} nombre={a.groups} plantilla={a.group} ir={ir} />

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-end justify-between gap-6">
        <div>
          <Antetitulo>{a.eyebrow}</Antetitulo>
          <h2 id={tituloId} className="mt-3.5 font-serif text-lead font-light leading-[1.2] md:mt-3 md:text-heading">
            {a.title}
          </h2>
        </div>
        {/* Desde md, las flechas junto al título; en móvil van debajo de la pista, con los puntos. */}
        {controles && (
          <div className="hidden gap-2.5 md:flex">
            {flecha('ant')}
            {flecha('sig')}
          </div>
        )}
      </div>
      {/* El relleno lateral deja ver el contorno de foco de la primera y la última tarjeta; el margen negativo lo
          compensa y scroll-padding mantiene el imán alineado con el título. Sin JavaScript se ve la barra. */}
      <ul
        ref={pista}
        className={`-mx-2 mt-5 flex snap-x snap-mandatory scroll-px-2 gap-3 overflow-x-auto px-2 py-2 md:mt-6 md:gap-6 ${
          controles ? '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden' : ''
        }`}
      >
        {asociados.map((asociado) => (
          <li
            key={asociado.id}
            className="min-w-0 shrink-0 basis-[calc((100%-0.75rem)/2)] snap-start md:basis-[calc((100%-3rem)/3)] lg:basis-[calc((100%-6rem)/5)]"
          >
            <EnlaceAsociado asociado={asociado} />
          </li>
        ))}
      </ul>
      {controles && (
        <>
          <div className="mt-2 hidden md:mt-3 md:block">{puntos}</div>
          <div className="mt-2 flex items-center justify-between md:hidden">
            {flecha('ant')}
            {puntos}
            {flecha('sig')}
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Franja global de asociados, entre <main> y el pie (la monta `RootLayout`), igual en todas las páginas. Sin
 * asociados no existe; con uno es una fila (rótulo a la izquierda, enlace a la derecha; apilado en móvil); de 2 a 4,
 * una rejilla con las mismas tarjetas que el carrusel; desde `MIN_CARRUSEL`, un carrusel. `asociados` permite probar
 * los modos.
 */
export function Asociados({ asociados = ASOCIADOS }: { asociados?: readonly Asociado[] }) {
  const { t } = useLang()
  const a = t.common.asociados
  const tituloId = useId()
  if (asociados.length === 0) return null

  const unico = asociados.length === 1 ? asociados[0] : undefined
  const carrusel = asociados.length >= MIN_CARRUSEL

  return (
    <section
      aria-labelledby={tituloId}
      aria-roledescription={carrusel ? a.carousel : undefined}
      className={`border-y border-t-huito/14 border-b-huito/20 bg-arena-clara px-6 text-huito ${
        unico ? 'pb-7 pt-8 md:py-7' : 'pb-5 pt-8 md:pb-8 md:pt-10'
      }`}
    >
      {unico ? (
        <div className="mx-auto max-w-6xl md:flex md:items-center md:gap-7">
          <div className="lg:flex lg:items-center lg:gap-7">
            <Antetitulo>{a.eyebrow}</Antetitulo>
            <Diamond className="hidden size-[7px] bg-ocre lg:block" />
            <h2 id={tituloId} className="mt-3.5 font-serif text-lead font-light leading-[1.2] lg:mt-0">
              {a.title}
            </h2>
          </div>
          <div className="mt-[18px] md:ml-auto md:mt-0">
            <EnlaceAsociado asociado={unico} fila />
          </div>
        </div>
      ) : carrusel ? (
        <Carrusel asociados={asociados} tituloId={tituloId} />
      ) : (
        <div className="mx-auto max-w-6xl">
          <Antetitulo>{a.eyebrow}</Antetitulo>
          <h2 id={tituloId} className="mt-3.5 font-serif text-lead font-light leading-[1.2] md:mt-3 md:text-heading">
            {a.title}
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 py-1 md:mt-7 md:grid-cols-3 md:gap-6 lg:grid-cols-5">
            {asociados.map((asociado) => (
              <li key={asociado.id} className="min-w-0">
                <EnlaceAsociado asociado={asociado} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
