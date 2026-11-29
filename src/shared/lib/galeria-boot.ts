import { LANGS, ROUTES } from '@/shared/i18n/routes'
import { PARAMETROS_FILTRO } from '@/shared/lib/galeria-url'

/**
 * Para que entrar a la Galería con un filtro en la URL no provoque un salto. El HTML prerenderizado trae todas las fotos
 * y el filtro solo puede aplicarse después de hidratar: mientras tanto, lo marcado con `data-espera-filtro` queda con
 * `visibility: hidden` (ocupa su sitio, pero no se ve; ver shared/styles/index.css).
 */

/** Atributo de <html> mientras el filtro de la URL no se ha aplicado. */
export const ATRIBUTO_PENDIENTE = 'data-filtro-pendiente'
/** Si pasado este tiempo React no ha aplicado el filtro (algo falló o va muy lento), se muestra todo igual. */
export const TOPE_MS = 1500

const RUTAS = LANGS.map((lang) => ROUTES.galeria[lang])

/**
 * Script mínimo y bloqueante para el <head>: se ejecuta antes del primer pintado. Solo actúa en la Galería y solo si la
 * URL trae alguno de los parámetros de filtro (los mismos que lee `leerFiltro`). Sin JavaScript no oculta nada.
 */
export const FILTRO_BOOT_SCRIPT = `(function(){try{var p=location.pathname;if(p.slice(-1)!=='/')p+='/';if(${JSON.stringify(RUTAS)}.indexOf(p)<0)return;var q=new URLSearchParams(location.search);if(!${JSON.stringify(PARAMETROS_FILTRO)}.some(function(n){return q.has(n)}))return;var d=document.documentElement,a=${JSON.stringify(ATRIBUTO_PENDIENTE)};d.setAttribute(a,'');setTimeout(function(){d.removeAttribute(a)},${TOPE_MS})}catch(e){}})()`

/** El filtro ya está aplicado en el DOM: se muestra. Llamar antes del pintado (useLayoutEffect). */
export const descubrirFiltrado = () => document.documentElement.removeAttribute(ATRIBUTO_PENDIENTE)
