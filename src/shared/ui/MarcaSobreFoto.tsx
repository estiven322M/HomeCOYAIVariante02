/**
 * El logo oficial sobre una foto: el tigre arriba a la derecha y el logotipo «ÉCOYAI» centrado abajo, sobre un degradado
 * que solo oscurece esa franja. Son los SVG de la marca, con su paleta (el tigre del favicon y del intro, y el logotipo
 * claro del encabezado); nunca se incrustan en la imagen. Va dentro de un contenedor posicionado (`relative`), encima de
 * la foto.
 *
 * Decorativo (`aria-hidden`): el texto alternativo describe solo la foto. Todo se mide en porcentajes del contenedor,
 * así que escala con él (en móvil ambos se ven más pequeños). Las medidas están pensadas para cajas 4:5: con ellas el
 * logotipo no pisa la escena de las fotos actuales. Al usarlo sobre otra foto, hay que comprobarlo.
 */
export function MarcaSobreFoto() {
  return (
    <div aria-hidden data-marca className="pointer-events-none absolute inset-0">
      <img
        src="/favicon.svg"
        alt=""
        width={2705}
        height={2752}
        loading="lazy"
        decoding="async"
        className="absolute right-[4.5%] top-[3.6%] h-auto w-[14%]"
      />
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-linear-to-t from-huito/75 via-huito/40 to-transparent" />
      <img
        src="/branding/ecoyai_titulo_claro.svg"
        alt=""
        width={4693}
        height={1040}
        loading="lazy"
        decoding="async"
        className="absolute bottom-[2.2%] left-1/2 h-auto w-[32%] -translate-x-1/2"
      />
    </div>
  )
}
