/**
 * Comprueba los nombres visibles del mapa del Putumayo. Se ejecuta DENTRO del navegador (`page.evaluate`): no puede usar
 * nada de fuera de su cuerpo. Reglas: un nombre sin guía queda dentro de su municipio y sin tocar el río; uno con guía
 * queda fuera de todos los municipios y la guía empieza en el suyo sin cruzar otro nombre ni otra guía; ninguno se corta
 * ni se solapa; y los que van sobre su municipio usan el color claro.
 */
export function revisarRotulos() {
  const svg = document.querySelector<SVGSVGElement>('figure svg[role="img"]')!
  const marco = svg.parentElement!.getBoundingClientRect()
  const matriz = svg.getScreenCTM()!
  const punto = (x: number, y: number) => Object.assign(svg.createSVGPoint(), { x, y })
  // `isPointInFill` necesita los trazados dibujados: copias invisibles de las definiciones.
  const capa = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  const formas = new Map(
    [...svg.querySelectorAll<SVGPathElement>('defs path')].map((p) => {
      const copia = p.cloneNode() as SVGPathElement
      copia.removeAttribute('id')
      copia.setAttribute('fill', 'none')
      capa.appendChild(copia)
      return [p.id.replace('mun-', ''), copia]
    }),
  )
  svg.appendChild(capa)
  const enForma = (id: string, x: number, y: number) => formas.get(id)!.isPointInFill(punto(x, y))
  const enAlguna = (x: number, y: number) => [...formas.keys()].some((id) => enForma(id, x, y))
  const rio = svg.querySelector<SVGPathElement>('[data-rio]')!
  const cauce = Array.from({ length: Math.ceil(rio.getTotalLength()) }, (_, i) => rio.getPointAtLength(i))

  type Caja = [number, number, number, number]
  const textos = [...svg.querySelectorAll<SVGTextElement>('text[data-rotulo]')].filter(
    (t) => t.dataset.rotulo !== 'rio' && t.getClientRects().length > 0,
  )
  const rotulos = textos.map((t) => {
    const em = parseFloat(getComputedStyle(t).fontSize)
    // Caja ajustada a la tinta de cada línea: de 0,76 em sobre la línea base a 0,22 em bajo ella.
    const cajas = [...t.querySelectorAll('tspan')].map((l): Caja => {
      const ancho = l.getComputedTextLength()
      const ancla = t.getAttribute('text-anchor')
      const x = Number(l.getAttribute('x')) - (ancla === 'start' ? 0 : ancla === 'end' ? ancho : ancho / 2)
      const base = Number(l.getAttribute('y')) + parseFloat(l.getAttribute('dy') ?? '0') * em
      return [x, base - 0.76 * em, x + ancho, base + 0.22 * em]
    })
    const anterior = t.previousElementSibling
    const guia =
      anterior?.tagName === 'path'
        ? anterior
            .getAttribute('d')!
            .match(/-?[0-9.]+/g)!
            .map(Number)
        : null
    return { id: t.dataset.rotulo!, t, cajas, guia }
  })

  const muestras = ([a, b, c, d]: Caja) =>
    Array.from({ length: 25 * 9 }, (_, k): [number, number] => [
      a - 1 + ((c - a + 2) * (k % 25)) / 24,
      b - 1 + ((d - b + 2) * Math.floor(k / 25)) / 8,
    ])
  const lado = (a: number[], b: number[], c: number[]) =>
    Math.sign((b[0]! - a[0]!) * (c[1]! - a[1]!) - (b[1]! - a[1]!) * (c[0]! - a[0]!))

  const fallos: string[] = []
  for (const { id, t, cajas, guia } of rotulos) {
    const falla = (que: string) => {
      const texto = `${id}: ${que}`
      if (!fallos.includes(texto)) fallos.push(texto)
    }
    for (const caja of cajas) {
      const [a, b, c, d] = caja
      const puntos = muestras(caja)
      if (!guia && !puntos.every(([x, y]) => enForma(id, x, y))) falla('sale de su municipio')
      if (guia && puntos.some(([x, y]) => enAlguna(x, y))) falla('con guía, pero pisa un municipio')
      if (cauce.some((p) => p.x > a - 1.5 && p.x < c + 1.5 && p.y > b - 1.5 && p.y < d + 1.5)) falla('toca el río')
      const p = punto(a, b).matrixTransform(matriz)
      const q = punto(c, d).matrixTransform(matriz)
      if (p.x < marco.left - 0.5 || q.x > marco.right + 0.5 || p.y < marco.top - 0.5 || q.y > marco.bottom + 0.5)
        falla('cortado')
      for (const otro of rotulos)
        if (otro.id !== id && otro.cajas.some((o) => a < o[2] && c > o[0] && b < o[3] && d > o[1]))
          falla(`se solapa con ${otro.id}`)
    }
    if (!guia && ['puerto-asis', 'puerto-leguizamo', 'orito', 'mocoa'].includes(id))
      if (!t.classList.contains('fill-arena')) falla('va sobre chagra sin el color claro')
    if (!guia) continue
    const [x1, y1, x2, y2] = guia as Caja
    if (!enForma(id, x1, y1)) falla('la guía no empieza en su municipio')
    const tramo = Array.from({ length: 101 }, (_, i) => [x1 + ((x2 - x1) * i) / 100, y1 + ((y2 - y1) * i) / 100])
    for (const otro of rotulos) {
      if (otro.id === id) continue
      if (otro.cajas.some((o) => tramo.some(([u, v]) => u! > o[0] && u! < o[2] && v! > o[1] && v! < o[3])))
        falla(`la guía cruza el nombre de ${otro.id}`)
      if (!otro.guia) continue
      const [p, q, r, s] = [[x1, y1], [x2, y2], otro.guia.slice(0, 2), otro.guia.slice(2)] as [
        number[],
        number[],
        number[],
        number[],
      ]
      if (lado(p, q, r) !== lado(p, q, s) && lado(r, s, p) !== lado(r, s, q))
        falla(`su guía se cruza con la de ${otro.id}`)
    }
  }
  capa.remove()
  return { vistos: rotulos.map((r) => r.id), fallos }
}
