import type { ReactNode } from 'react'

/** Bloque de «no hay fotos que mostrar»: rombos, título, texto y acciones (a todo el ancho en móvil). */
export function Aviso({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="border-y border-carbon/15 py-12 md:py-16">
      <div aria-hidden className="rombos-separador w-[100px] opacity-100" />
      <h2 className="mt-6 font-serif text-list-title font-light">{title}</h2>
      <p className="mt-3.5 max-w-[34rem] text-body leading-relaxed text-carbon/85">{text}</p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div>
    </div>
  )
}
