import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToString } from 'react-dom/server'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAt } from '@test/render'
import { dict } from '@/content'
import { LangFromUrl } from '@/shared/i18n'
import { Compromiso } from './components/Compromiso'
import { FichaDialogo } from './components/FichaDialogo'

const langs = [
  ['es', '/proyectos/'],
  ['en', '/en/projects/'],
] as const

function Sonda() {
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <pre data-testid="url">{pathname + hash}</pre>
      <button type="button" onClick={() => navigate(-1)}>
        atrás del sistema
      </button>
    </>
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe.each(langs)('Proyectos · fichas del compromiso (%s)', (lang, path) => {
  const compromiso = dict[lang].proyectos.items[0].compromiso
  const c = dict[lang].proyectos.fichas

  const montar = () =>
    renderAt(
      <>
        <Compromiso data={compromiso} />
        <Sonda />
      </>,
      path,
    )
  /** Sin CSS, jsdom junta el título y el rótulo sin espacio; en el navegador lo lleva (lo prueban las e2e). */
  const tarjeta = (titulo: string) =>
    screen.getByRole('button', { name: (nombre) => nombre.startsWith(titulo) && nombre.endsWith(c.ver) })
  const dialogo = () => screen.queryByRole('dialog')

  it('cada tarjeta es entera un botón que anuncia un diálogo; ninguna ficha está montada', () => {
    const { container } = montar()
    for (const r of compromiso.refs) expect(tarjeta(r.title)).toHaveAttribute('aria-haspopup', 'dialog')
    expect(container.querySelectorAll('li[data-ficha] a')).toHaveLength(0)
    expect(container.querySelector('audio')).toBeNull()
    expect(dialogo()).toBeNull()
  })

  it.each(compromiso.refs.map((r) => [r.id, r] as const))(
    'la ficha %s: título, línea, resumen, audio de este idioma, transcripción y enlaces externos',
    async (id, r) => {
      montar()
      await userEvent.click(tarjeta(r.title))
      const d = screen.getByRole('dialog', { name: r.title })
      expect(d).toHaveAttribute('aria-modal', 'true')
      expect(within(d).getByRole('button', { name: c.cerrar })).toHaveFocus()
      for (const texto of [r.ficha.linea, r.ficha.resumen, c.notaVoz]) expect(d.textContent).toContain(texto)

      const audio = d.querySelector('audio')!
      expect(audio).toHaveAttribute('src', `/audio/compromiso/${id}-${lang}.mp3`)
      expect(existsSync(join(process.cwd(), 'public', audio.getAttribute('src')!))).toBe(true)
      expect(audio).toHaveAttribute('preload', 'none')
      expect(audio.controls).toBe(true)
      expect(audio.autoplay).toBe(false)
      expect(audio.muted).toBe(false)
      expect(audio.hasAttribute('muted')).toBe(false)
      expect(audio).toHaveAccessibleName(c.audio.replace('{titulo}', r.title))

      const detalles = d.querySelector('details')!
      expect(detalles.open).toBe(false)
      expect(detalles.querySelector('summary')).toHaveTextContent(c.transcripcion)
      expect(detalles.querySelector('p')?.textContent).toBe(r.ficha.transcripcion)

      const enlaces = within(d).getAllByRole('link')
      const documentos = [r.ficha.pdf, ...(r.ficha.fuente ? [r.ficha.fuente] : [])]
      expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(documentos.map((x) => x.href))
      const rotulos = [r.ficha.pdf.texto ?? c.leerPdf, c.fuente]
      enlaces.forEach((a, i) => {
        expect(a).toHaveAttribute('target', '_blank')
        expect(a).toHaveAttribute('rel', 'noopener noreferrer')
        expect(a).toHaveAccessibleName(`${rotulos[i]}, ${c.nuevaPestana}`)
        if (documentos[i]!.enEspanol) expect(a).toHaveAccessibleDescription(c.enEspanol)
        else expect(a).not.toHaveAttribute('aria-describedby')
      })
      // Solo el Decenio en inglés no es un PDF directo: un único botón que no promete «(PDF)».
      const paginaConVisor = lang === 'en' && id === 'decenio-unesco'
      expect(enlaces).toHaveLength(paginaConVisor ? 1 : 2)
      if (paginaConVisor) expect(enlaces[0]).toHaveAccessibleName(`Read the document, ${c.nuevaPestana}`)
      else expect(enlaces[0]).toHaveAccessibleName(/PDF/)
    },
  )

  it('cerrar con el botón: pausa el audio y devuelve el foco a la tarjeta', async () => {
    const pausa = vi.spyOn(window.HTMLMediaElement.prototype, 'pause')
    montar()
    const r = compromiso.refs[1]!
    await userEvent.click(tarjeta(r.title))
    expect(pausa).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: c.cerrar }))
    expect(dialogo()).toBeNull()
    expect(pausa).toHaveBeenCalled()
    expect(tarjeta(r.title)).toHaveFocus()
  })

  it.each(['cancel (Esc)', 'close (el navegador)', 'clic en el fondo', 'atrás del sistema'])(
    'también al cerrar con %s',
    async (como) => {
      const pausa = vi.spyOn(window.HTMLMediaElement.prototype, 'pause')
      montar()
      const r = compromiso.refs[3]!
      await userEvent.click(tarjeta(r.title))
      const d = screen.getByRole('dialog')
      if (como === 'cancel (Esc)') fireEvent(d, new Event('cancel', { cancelable: true }))
      else if (como === 'close (el navegador)') fireEvent(d, new Event('close'))
      else if (como === 'clic en el fondo') await userEvent.click(d)
      else await userEvent.click(screen.getByText('atrás del sistema'))
      expect(dialogo()).toBeNull()
      expect(pausa).toHaveBeenCalled()
      expect(tarjeta(r.title)).toHaveFocus()
      expect(screen.getByTestId('url')).toHaveTextContent(path)
    },
  )

  it('un clic dentro de la ficha no la cierra', async () => {
    montar()
    await userEvent.click(tarjeta(compromiso.refs[0]!.title))
    await userEvent.click(screen.getByRole('heading', { name: compromiso.refs[0]!.title, level: 2 }))
    await userEvent.click(screen.getByText(c.transcripcion))
    expect(dialogo()).not.toBeNull()
  })

  it('en el HTML prerenderizado cada tarjeta es un enlace directo al PDF, sin botones ni audio', () => {
    const html = renderToString(
      <MemoryRouter initialEntries={[path]}>
        <LangFromUrl>
          <Compromiso data={compromiso} />
        </LangFromUrl>
      </MemoryRouter>,
    )
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const enlaces = [...doc.querySelectorAll('li[data-ficha] > a')]
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual(compromiso.refs.map((r) => r.ficha.pdf.href))
    enlaces.forEach((a, i) => {
      const { texto = c.leerPdf, enEspanol } = compromiso.refs[i]!.ficha.pdf
      expect(a.textContent).toContain(enEspanol ? `${texto}, ${c.enEspanol}` : texto)
      expect(a.textContent).not.toContain(c.ver)
    })
    expect(doc.querySelector('button, audio, dialog')).toBeNull()
  })

  it('una ficha sin fuente oficial muestra solo el botón del PDF', () => {
    const r = compromiso.refs[0]!
    renderAt(<FichaDialogo titulo={r.title} ficha={{ ...r.ficha, fuente: undefined }} onCerrar={() => {}} />, path)
    const enlaces = within(screen.getByRole('dialog')).getAllByRole('link')
    expect(enlaces.map((a) => a.getAttribute('href'))).toEqual([r.ficha.pdf.href])
  })
})
