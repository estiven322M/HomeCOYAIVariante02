import type { Proyecto } from '@/content/es/proyectos'

/** Leyenda de los dos colores del mapa y, debajo en letra pequeña, el crédito que exigen las licencias de las fuentes. */
export function LeyendaMapa({ data }: { data: Proyecto['resguardos']['mapa'] }) {
  const { leyenda, credito } = data
  const enlace = 'underline underline-offset-2 hover:text-huito'
  return (
    <figcaption className="mt-2 border-t border-huito/15 px-4 pt-4 lg:px-0">
      <ul className="flex flex-col gap-2 text-ui text-huito/80 sm:flex-row sm:flex-wrap sm:gap-x-6">
        {(
          [
            ['bg-chagra', leyenda.destacados],
            ['bg-tierra-suave', leyenda.otros],
          ] as const
        ).map(([color, texto]) => (
          <li key={color} className="flex items-center gap-2">
            <span aria-hidden className={`size-4 flex-none border border-huito/20 ${color}`} />
            {texto}
          </li>
        ))}
      </ul>
      <p data-credito className="mt-3 text-caption text-huito/70">
        {credito.limites} Departamento Administrativo Nacional de Estadística - DANE:{' '}
        <a href="https://www.dane.gov.co" className={enlace}>
          www.dane.gov.co
        </a>{' '}
        (MGN 2025,{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" className={enlace}>
          CC BY 4.0
        </a>
        ), {credito.adaptacion}. {credito.rio}{' '}
        <a href="https://www.openstreetmap.org/copyright" className={enlace}>
          {credito.osm}
        </a>
        .
      </p>
    </figcaption>
  )
}
