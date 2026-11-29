import { MUNICIPIOS, type MunicipioId } from '@/content/territorio'
import { MAPA_GEO } from '@/features/proyectos/mapa-geo'
import {
  DESTACADOS,
  ROTULO_RIO,
  ROTULOS_AMPLIO,
  ROTULOS_ESTRECHO,
  type Destacado,
  type Rotulo,
} from '@/features/proyectos/mapa-rotulos'
import { usePunteroMapa } from '@/features/proyectos/usePunteroMapa'

const esDestacado = (id: MunicipioId): id is Destacado => (DESTACADOS as readonly string[]).includes(id)

/** Nombre de un municipio: los destacados, grandes en la serif; el resto, pequeños. Sobre su color solo si va dentro. */
function Nombre({ id, rotulo, tamano }: { id: MunicipioId; rotulo: Rotulo; tamano: string }) {
  const lineas = rotulo.lineas ?? [MUNICIPIOS[id]]
  const destacado = esDestacado(id)
  const color = destacado && !rotulo.guia ? 'fill-arena' : 'fill-huito'
  return (
    <>
      {rotulo.guia && <path d={`M${rotulo.guia.slice(0, 2)}L${rotulo.guia.slice(2)}`} className="stroke-huito/60" />}
      <text
        data-rotulo={id}
        textAnchor={rotulo.ancla ?? 'middle'}
        className={`${destacado ? 'cursor-pointer font-serif' : 'font-sans'} ${tamano} ${color}`}
      >
        {lineas.map((linea, i) => (
          <tspan key={linea} x={rotulo.x} y={rotulo.y} dy={`${(i - (lineas.length - 1) / 2) * 1.1 + 0.35}em`}>
            {linea}
          </tspan>
        ))}
      </text>
    </>
  )
}

/**
 * Mapa del Putumayo en SVG inline: los 13 municipios (límites del DANE), el río (OpenStreetMap) y el mapa de ubicación
 * en Colombia. Es una imagen (`role="img"`) con nombre y descripción. Según el ancho del contenedor muestra los 13
 * nombres o solo los cuatro destacados (y entonces recorta el margen de los rótulos y oculta el mapa de ubicación).
 */
export function MapaPutumayo({
  titulo,
  descripcion,
  rio,
  pais,
  seleccionado = null,
  alElegir,
}: {
  titulo: string
  descripcion: string
  /** Nombre del río. */
  rio: string
  /** Rótulo del mapa de ubicación. */
  pais: string
  seleccionado?: Destacado | null
  /** Se eligió un municipio destacado con el puntero. */
  alElegir?: (id: Destacado, medio: 'cursor' | 'clic') => void
}) {
  const { ubicacion } = MAPA_GEO
  const puntero = usePunteroMapa(alElegir)
  return (
    <div className="@container overflow-hidden">
      {/* Los gestos son un atajo de puntero: no hay nada enfocable en el mapa y el teclado usa la lista. */}
      <svg
        {...puntero}
        role="img"
        aria-labelledby="mapa-putumayo-titulo"
        aria-describedby="mapa-putumayo-desc"
        viewBox="-98 -34 668 380"
        className="-ml-[15.6%] block h-auto w-[115.6%] max-w-none @min-[520px]:ml-0 @min-[520px]:w-full"
      >
        <title id="mapa-putumayo-titulo">{titulo}</title>
        <desc id="mapa-putumayo-desc">{descripcion}</desc>
        <defs>
          {MAPA_GEO.municipios.map((m) => (
            <path key={m.id} id={`mun-${m.id}`} d={m.d} />
          ))}
        </defs>
        {/* Bordes de 1,5 px (en unidades del viewBox son más en el mapa estrecho, que se dibuja a menor escala). Son del
            color del fondo: separan los municipios y por fuera no se ven (un contorno aparte duplicaba la línea). */}
        <g strokeLinejoin="round" className="stroke-arena-clara [stroke-width:2.3] @min-[520px]:[stroke-width:1.75]">
          {MAPA_GEO.municipios.map((m) => (
            <use
              key={m.id}
              href={`#mun-${m.id}`}
              data-municipio={m.id}
              className={
                m.id === seleccionado
                  ? 'cursor-pointer fill-chagra-oscura'
                  : esDestacado(m.id)
                    ? 'cursor-pointer fill-chagra'
                    : 'fill-tierra-suave'
              }
            />
          ))}
        </g>
        <path
          data-rio
          d={MAPA_GEO.rio}
          fill="none"
          strokeWidth={1.8}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="pointer-events-none stroke-rio"
        />
        {seleccionado && (
          // Ocre con un filo huito fino a cada lado.
          <g fill="none" strokeLinejoin="round" className="pointer-events-none">
            <use href={`#mun-${seleccionado}`} strokeWidth={4.2} className="stroke-huito" />
            <use href={`#mun-${seleccionado}`} strokeWidth={2.6} className="stroke-ocre" />
          </g>
        )}
        <g className="@min-[520px]:hidden">
          {DESTACADOS.map((id) => (
            <Nombre key={id} id={id} rotulo={ROTULOS_ESTRECHO[id]} tamano="text-[23px]" />
          ))}
        </g>
        <g className="hidden @min-[520px]:block">
          {MAPA_GEO.municipios.map(({ id }) => (
            <Nombre
              key={id}
              id={id}
              rotulo={ROTULOS_AMPLIO[id]}
              tamano={esDestacado(id) ? 'text-[21px]' : 'text-[14px]'}
            />
          ))}
          <text
            data-rotulo="rio"
            x={ROTULO_RIO.x}
            y={ROTULO_RIO.y}
            transform={`rotate(${ROTULO_RIO.giro} ${ROTULO_RIO.x} ${ROTULO_RIO.y})`}
            textAnchor="middle"
            className="fill-rio-oscuro font-serif text-[14px] italic"
          >
            {rio}
          </text>
          <path d={ubicacion.colombia} className="fill-tierra-suave" />
          <path d={ubicacion.putumayo} className="fill-chagra" />
          <text
            x={ubicacion.centro}
            y={ubicacion.base + 16}
            textAnchor="middle"
            className="fill-huito font-sans text-[14px] font-medium"
          >
            {pais}
          </text>
        </g>
      </svg>
    </div>
  )
}
