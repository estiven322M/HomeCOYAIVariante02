// Infracciones de axe conocidas y páginas que se revisan. Las comparten site.e2e.test.ts (todas las páginas en
// «Normal») y accesibilidad.e2e.test.ts (las mismas con cada opción del panel de accesibilidad).
import { LANGS, ROUTES, pathFor, type RouteKey } from '@/shared/i18n/routes'

// La lista KNOWN recoge infracciones que YA existían en otras páginas, el encabezado y el pie y que no se corrigen en la
// Fase 3 (están en docs/known-issues.md, «Accesibilidad detectada por axe»). Cualquier otra infracción hace fallar la
// prueba, y Nosotros no tiene ninguna propia. Al corregir una, quítala de aquí.
export type Known = { rule: string; page?: RouteKey | 'notFound'; html?: RegExp }
export const KNOWN: Known[] = [
  // Selector de idioma del encabezado (aria-label sin el texto visible). El del pie no lleva aria-label: no queda exento.
  { rule: 'label-content-name-mismatch', html: /^(?=.*aria-label=)(?=.*hreflang=)/ },
  { rule: 'color-contrast', page: 'home', html: /text-carbon\/60|text-\[(?:11px|0\.6875rem)\]/ }, // eyebrow y descripciones de «Explora»
  { rule: 'list', page: 'home' }, // la lista de «Explora» contiene <div> (Reveal) entre <ul> y <li>
  { rule: 'listitem', page: 'home' },
]

export const AXE_PAGES = [
  ...(Object.keys(ROUTES) as RouteKey[]).flatMap((key) =>
    LANGS.map((lang) => ({ key: key as RouteKey | 'notFound', lang, path: pathFor(key, lang) })),
  ),
  ...LANGS.map((lang) => ({ key: 'notFound' as const, lang, path: lang === 'es' ? '/no-existe/' : '/en/no-existe/' })),
]

/** ¿Es una infracción ya conocida (en KNOWN) para esta página? */
export const esConocida = (regla: string, pagina: RouteKey | 'notFound', html: string) =>
  KNOWN.some((k) => k.rule === regla && (!k.page || k.page === pagina) && (!k.html || k.html.test(html)))
