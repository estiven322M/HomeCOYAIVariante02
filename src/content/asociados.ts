// Asociados de la franja global sobre el pie: los datos que NO dependen del idioma, una sola vez. Los rótulos van en
// content/{es,en}/common.ts (`asociados`). Sin asociados, la franja no existe; de 1 a 4 es una fila estática y desde 5,
// un carrusel. Ver «Franja de asociados» en docs/ARCHITECTURE.md.

export type Asociado = {
  /** Único y estable: clave de React y nombre del archivo del logo. */
  id: string
  /** Nombre tal como lo escribe el asociado: forma el nombre accesible del enlace y sustituye al logo si no lo hay. */
  nombre: string
  /** Sitio del asociado, completo y con https. */
  url: string
  /**
   * Logo opcional en public/asociados/: `<id>.svg`, o un PNG transparente pasado a `<id>-<ancho>.webp` con
   * `pnpm images`. Ancho y alto intrínsecos: reservan su proporción y evitan saltos. Sin logo se muestra el nombre en
   * Fraunces. Ver «Franja de asociados» en docs/ARCHITECTURE.md.
   */
  logo?: { src: string; ancho: number; alto: number }
}

export const ASOCIADOS: readonly Asociado[] = [
  { id: 'tao-zen-family', nombre: 'Tao Zen Family', url: 'https://www.taozenfamily.com' },
]
