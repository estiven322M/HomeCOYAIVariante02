/**
 * ¿Pidió el visitante movimiento reducido? Lo pidió si su sistema lo dice o si activó «Pausar animaciones» en el panel
 * de accesibilidad (`data-a11y-pausa` en <html>, que el script de <head> pone antes de pintar). Solo en el cliente
 * (efectos o manejadores), nunca durante el render. Es la única fuente: videos, intro, carruseles y desplazamientos.
 */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  (document.documentElement.hasAttribute('data-a11y-pausa') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches)

/**
 * Avisa cuando el visitante activa o desactiva «Pausar animaciones» con la página abierta, para detener en el momento
 * lo que ya se mueve (videos, avance automático). Devuelve la función para dejar de escuchar.
 */
export function alCambiarPausa(avisar: (pausado: boolean) => void): () => void {
  const html = document.documentElement
  const obs = new MutationObserver(() => avisar(html.hasAttribute('data-a11y-pausa')))
  obs.observe(html, { attributes: true, attributeFilter: ['data-a11y-pausa'] })
  return () => obs.disconnect()
}
