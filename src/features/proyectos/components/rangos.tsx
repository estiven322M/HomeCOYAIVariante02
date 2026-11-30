import { Fragment } from 'react'

/** Envuelve los rangos de años («2022–2032») en un `<span>` que no se parte; el texto sale de `content` tal cual. */
export function sinCortarRangos(text: string) {
  // El split con grupo de captura deja los rangos en las posiciones impares.
  return text.split(/(\d{4}–\d{4})/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}
