import { useId } from 'react'
import { ASOCIADOS, type Asociado } from '@/content/asociados'
import { useLang } from '@/shared/i18n'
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
      className={`group flex text-huito ${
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

/**
 * Franja global de asociados, entre <main> y el pie (la monta `RootLayout`), igual en todas las páginas. Sin
 * asociados no existe; con uno es una fila (rótulo a la izquierda, enlace a la derecha; apilado en móvil); de 2 a 4,
 * una rejilla con las mismas tarjetas que el carrusel. `asociados` permite probar los modos.
 */
export function Asociados({ asociados = ASOCIADOS }: { asociados?: readonly Asociado[] }) {
  const { t } = useLang()
  const a = t.common.asociados
  const tituloId = useId()
  if (asociados.length === 0) return null

  const unico = asociados.length === 1 ? asociados[0] : undefined

  return (
    <section
      aria-labelledby={tituloId}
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
