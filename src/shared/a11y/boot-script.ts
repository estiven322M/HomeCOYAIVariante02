import { CLAVE, FUENTES_NEGRITA, ID_FUENTES_NEGRITA, INTERRUPTORES } from './preferencias'

/**
 * Script mínimo y bloqueante para el <head>, ANTES del del intro: lee las preferencias guardadas y pone los
 * atributos `data-a11y-*` en <html> antes del primer pintado, así que no hay parpadeo al cargar con texto grande o
 * alto contraste. Es la misma traducción que `atributos()` de preferencias.ts (una prueba lo comprueba), pero
 * autónoma y en ES5: corre antes que cualquier otro código. Con «Texto en negrita» añade además el <link> de los pesos
 * 700/600, que nadie descarga sin esa opción. Con `pausa`, el script del intro ve `data-a11y-pausa` y no lo muestra.
 * Sin localStorage (bloqueado o modo privado estricto) no hace nada: el sitio queda como por defecto.
 */
export const A11Y_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,o=JSON.parse(localStorage.getItem(${JSON.stringify(CLAVE)})||'{}')||{},m=function(q){return matchMedia(q).matches};if(o.texto==='grande'||o.texto==='muy-grande')d.setAttribute('data-a11y-texto',o.texto);if(typeof o.contraste==='boolean'?o.contraste:m('(prefers-contrast: more)'))d.setAttribute('data-a11y-contraste','');${JSON.stringify(INTERRUPTORES)}.forEach(function(k){if(o[k]===true&&(k!=='guia'||m('(hover: hover) and (pointer: fine)')))d.setAttribute('data-a11y-'+k,'')});if(o.negrita===true){var l=document.createElement('link');l.rel='stylesheet';l.id=${JSON.stringify(ID_FUENTES_NEGRITA)};l.href=${JSON.stringify(FUENTES_NEGRITA)};document.head.appendChild(l)}}catch(e){}})()`
