# Arquitectura

Principio rector: **arquitectura proporcional**. Cada carpeta, librería o regla existe por un problema real de este
proyecto (un solo desarrollador, sitio estático, contenido mayormente fijo, bilingüe). Lo que no se justifica, no
se añade. Las decisiones y sus alternativas descartadas están en [`docs/adr/`](./adr).

## Estado actual (Fase 3)

Sitio estático generado con **React Router 8.5.1 en modo framework** (`ssr: false` + `prerender`), sobre Vite 8,
React 19.3 y Tailwind v4. Ocho páginas en dos idiomas (inicio, nosotros, proyectos, salud, eventos, galería,
colaborar y contacto) más la 404; el build escribe un HTML por ruta en `build/client` y en el navegador React hidrata ese HTML.
Todos los enlaces internos salen de la tabla de rutas.

## Estructura

```
src/
  app/              raíz de la aplicación (React Router)
    root.tsx          documento HTML de todas las rutas (Layout) + proveedores
    routes.ts         registro de rutas, generado desde la tabla de rutas
    routes/           un módulo por página (home, nosotros, proyectos, salud, eventos, galeria, colaborar, contacto, not-found)
    DocumentHead.tsx  <title>, descripción, robots, canonical, hreflang, Open Graph
    ErrorBoundary.tsx pantalla de respaldo accesible
    layout/           RootLayout (<main id="contenido">), Intro (overlay), SideNav, Asociados (franja sobre el pie),
                      Footer + FooterPaisaje (pie global), FocusOnNavigate
  pages/            un componente por página; solo ensambla secciones
  features/         un dominio por carpeta (hoy: home, nosotros, proyectos, salud, eventos, galeria)
    <dominio>/components/  componentes propios del dominio
  shared/
    ui/             componentes genéricos sin lógica de negocio (Button, Eyebrow, Reveal…)
    hooks/          hooks reutilizables (useScrollY, useViewportHeight)
    lib/            utilidades (prefersReducedMotion)
    i18n/           idioma: LangProvider, LangSwitch, tabla de rutas (routes.ts)
    intro/          contexto del intro y script de arranque
    styles/         Tailwind, tokens (@theme) y estilos globales
  content/          textos tipados por idioma y dominio (capa hoja)
  env.ts            variables de entorno tipadas (VITE_*)
react-router.config.ts   modo framework: appDirectory, ssr: false, prerender
config/             plugins de Vite: robots.txt y plugins de Figma (aislados)
scripts/            preview.mjs (sirve build/client como Netlify), finalize-build.mjs (404.html), capture.mjs y
                    capture-footer.mjs y capture-asociados.mjs (capturas), measure-intro.mjs (mide la duración del intro) e images.mjs (`pnpm images`: derivados optimizados)
assets-src/         originales de las imágenes que no están ya en `public/` (entrada de `pnpm images`)
docs/               esta documentación, ADR y problemas conocidos
test/               render con router, preparación común y verificación posterior al build (post-build/)
e2e/                pruebas de extremo a extremo con Playwright (menú, idioma, 404, intro; el pie en footer.e2e.test.ts y la franja de asociados en asociados.e2e.test.ts)
```

Solo existen las features que tienen contenido propio. `colaborar` y `contacto` no tienen feature:
sus páginas reutilizan secciones existentes (`Colaborar` de `home`, con `asPage`) o componentes de `shared/ui`.
No se crean carpetas vacías.

## Reglas de dependencia

| Capa       | Puede importar de                           | No puede importar de             |
| ---------- | ------------------------------------------- | -------------------------------- |
| `content`  | solo de sí misma                            | todo lo demás                    |
| `shared`   | `shared`; `shared/i18n` además de `content` | `app`, `pages`, `features`       |
| `features` | `shared`, `content`                         | `app`, `pages`, **otra feature** |
| `pages`    | `features`, `shared`, `content`             | `app`                            |
| `app`      | todas                                       | —                                |

Además, **entre carpetas siempre se usa el alias `@`** (`@/shared/ui/Button`). Los imports relativos solo pueden
bajar o quedarse en la misma carpeta (`./Hero`, `./components/Hero`); `../` está prohibido. Así la regla de capas
no se puede esquivar con una ruta relativa. **Única excepción:** `src/app/routes.ts`, que React Router evalúa en
Node fuera de Vite (donde el alias no existe) y lleva un `eslint-disable` explicado.

Se hacen cumplir con `no-restricted-imports` en [`eslint.config.js`](../eslint.config.js) (sin plugins extra).
`pnpm lint` falla si se rompe una regla, tanto en local como en CI.

Si una feature necesita algo de otra, ese algo es `shared` (súbelo) o se compone en `pages`.

## Rutas e idioma

- Español **sin prefijo** (`/`, `/nosotros/`); inglés con prefijo `/en/` (`/en/`, `/en/about/`).
- **Nunca** se sirve lo mismo en `/` y `/es`: `/es` no existe.
- El idioma sale **solo de la URL** (`langFromPath`). No hay `localStorage`, `navigator` ni redirecciones
  automáticas por idioma del navegador.
- **Política de URLs: todas terminan en barra final** (`/en/`, no `/en`). Es la URL que se sirve (`en/index.html`)
  y la que usan `canonical`, `hreflang`, `og:url` y los enlaces internos.
- La **tabla de rutas** (`src/shared/i18n/routes.ts`) es la única fuente: clave de página y un slug por idioma.
  De ella salen el registro de rutas (`app/routes.ts`), la lista de prerender (`react-router.config.ts`), el
  selector de idioma, la cabecera del documento y **todos los enlaces internos** (`pathFor`, `useNav`, `usePathFor`):

| Clave             | Español                          | Inglés                                 |
| ----------------- | -------------------------------- | -------------------------------------- |
| `home`            | `/`                              | `/en/`                                 |
| `nosotros`        | `/nosotros/`                     | `/en/about/`                           |
| `proyectos`       | `/proyectos/`                    | `/en/projects/`                        |
| `salud`           | `/salud-y-medicina-tradicional/` | `/en/health-and-traditional-medicine/` |
| `eventos`         | `/eventos/`                      | `/en/events/`                          |
| `galeria`         | `/galeria/`                      | `/en/gallery/`                         |
| `colaborar`       | `/colaborar/`                    | `/en/collaborate/`                     |
| `contacto`        | `/contacto/`                     | `/en/contact/`                         |
| `privacidad`      | `/privacidad/`                   | `/en/privacy/`                         |
| `gracias`         | `/gracias/`                      | `/en/thank-you/`                       |
| 404 (`NOT_FOUND`) | `/404/` → `404.html`             | `/en/404/` → `en/404.html`             |

`privacidad` y `gracias` están en `ROUTES` pero **no** en `NAV_KEYS` (ni en el menú, «Explora» o el pie) y siempre llevan `noindex`
(`NOINDEX_ROUTES`).

`NAV_KEYS` fija las páginas del menú, de «Explora» y del pie (en ese orden, igual que `common.nav`): Nosotros, Proyectos,
Salud y medicina tradicional, Eventos, Galería, Donaciones / Alianzas y Contacto. El menú lateral con 7 entradas cabe sin
scroll en 1280×720 y se desplaza (`overflow-y-auto`) en pantallas bajas; una e2e lo comprueba. «Colaborar»
cubre «Donaciones / Alianzas». Ningún enlace interno es un `<a href="#ancla">` sin destino: un test los recorre todos.

- **Anclas.** Los `id` de las anclas son **los mismos en español e inglés** (Nosotros: `#historia`, `#mision`,
  `#valores`, `#equipo`) porque el selector de idioma conserva el hash
  (`/nosotros/#historia` ↔ `/en/about/#historia`). Al añadir un ancla, el `id` no se traduce.
- **Navegación en el cliente.** Los enlaces internos son `<Link>` de React Router (sin recargar). Al navegar, el
  foco pasa al `<h1>` de la página (o al elemento del hash) con `FocusOnNavigate`; `ScrollRestoration` sube al
  inicio o baja al ancla, y `scroll-mt-20` en las secciones deja el destino bajo el encabezado fijo. El salto de
  contenido apunta a `<main id="contenido">`, que existe en todas las páginas.
- **Encabezado.** Transparente solo sobre el hero de la portada; en las demás páginas tiene el mismo fondo sólido
  que aparece al hacer scroll.
- **Pie global** (`app/layout/Footer.tsx`): enlaces reales a todas las páginas, así que sin JavaScript basta para
  recorrer el sitio. Ver «Pie global». Encima, la franja de asociados (`app/layout/Asociados.tsx`; ver «Franja de
  asociados»).
- **Páginas con contenido por llegar** (`colaborar`; y `contacto`, que solo
  tiene `ProvisionalPage`: su nombre y descripción de `common.nav` como título y entradilla): título, el texto que ya
  existe y `SoonNotice` («Esta sección estará disponible pronto» + enlace a la portada). Ningún botón apunta a la página en la
  que está (un test lo comprueba).

- **SEO bilingüe.** Cada página lleva `<html lang>` correcto, `<title>`, `meta description`, `canonical`,
  `hreflang` (`es`, `en` y `x-default` hacia la versión en español) y `og:locale`. Los textos salen de
  `content/{es,en}/meta.ts`. Las URL son absolutas si se define `VITE_SITE_URL` y relativas a la raíz si no.
- **Selector de idioma.** `LangSwitch` es un enlace (`<a hreflang>`) a la misma página en el otro idioma, **conservando
  el hash** (`alternatePath`). Conserva el aspecto del interruptor ES | EN y el punto de lectura (`preventScrollReset`).
  Navega en cliente, sin recargar. En una URL que no es una página (la 404) lleva a la **portada** del otro idioma (igual que el enlace «Read in English» de la 404).
- **Netlify y la barra final.** Netlify redirige `/en` a `/en/` (301) porque existe `en/index.html`; verificado con
  `curl -I` (2026-11-22). No hace falta una regla propia (puede provocar un bucle).

## Contenido

- `src/content/{es,en}/<dominio>.ts`: **`es` es la fuente de verdad y define el tipo**; `en` debe satisfacerlo
  (una clave que falte rompe `pnpm typecheck`). Sin librería de i18n: con dos idiomas y textos estáticos bastan
  diccionarios tipados.
- **Un espacio de nombres por dominio:** `t.common.*`, `t.home.*`, `t.nosotros.*`, `t.meta.*`
  (`content/{es,en}/index.ts`). Una clave repetida entre dominios no se sobrescribe en silencio.
- `content/{es,en}/meta.ts` contiene los metadatos del documento por página (`meta.pages.<clave>`) y el título de la 404. Las descripciones **se derivan de textos que ya existen** (mismas claves, sin copiarlos); las dos que se recortan
  para no pasar de 160 caracteres usan `cut`. `DocumentHead` indexa con `RouteKey`: añadir una ruta sin sus metadatos
  rompe el typecheck. Una URL que no es una página es la 404: `noindex`, sin canonical ni hreflang.

## Pie global

Uno solo, igual en todas las páginas (también la 404, Privacidad y Gracias): `Footer` lo monta `RootLayout` después de
`<main>` y de la franja de asociados. Diseño «Dosel al atardecer».

- **Contenido:** marca y lema; la ubicación es `common.sideNav.place` (la misma del menú); «Explora» sale de
  `useNav()` (`NAV_KEYS`) y desde `md` se llena por columnas (4 filas), así que el orden visible es el del DOM.
- **Idioma:** `useLangLinks()` (`shared/i18n`), la misma lógica que el selector del encabezado. El activo es un
  `<span aria-current="true">` y el otro un enlace con `lang` y `hrefLang`. A diferencia del encabezado, no conserva el
  desplazamiento: la página destino abre arriba (o en el ancla), donde queda el foco.
- **Contacto y redes** (`content/contacto.ts`, una sola vez para los dos idiomas): `correo`, `whatsapp` y `redes`, todos
  opcionales. **Sin dato, el bloque no existe** (nunca un «pendiente»); hoy no hay ninguno. El correo es `mailto:` y
  puede partirse (antes de la «@» y, si hace falta, por donde sea). WhatsApp (`https://wa.me/<dígitos>`) y las redes
  abren en pestaña nueva con `rel="noopener noreferrer"`, y cada icono se llama como su red.
- **Demo local de esos datos:** `FOOTER_DEMO=1 pnpm build` (todos) o `FOOTER_DEMO=parcial pnpm build` (en PowerShell,
  `$env:FOOTER_DEMO='1'`) cambian `content/contacto.ts` por datos ficticios. Después hay que volver a construir sin la
  variable; `verify:build` falla si llegan al build. `node scripts/capture-footer.mjs --label <nombre>` captura el pie
  del build actual y mide áreas táctiles, desbordes, líneas del contacto y axe.
- **Política de privacidad:** el enlace está implementado y **oculto** con `PRIVACIDAD_EN_PIE`
  (`shared/i18n/routes.ts`) mientras la política sea provisional. Con el interruptor apagado, `verify:build` y las e2e
  prohíben el enlace.
- **Encabezados y foco:** los rótulos de columna son `<h2>`; el pie lleva `.sobre-huito` (foco ocre, 6,9:1).

### Paisaje (`FooterPaisaje`)

SVG inline decorativo (`aria-hidden`). Trae su propio cielo (tierra suave), así que el pie se ve igual tenga encima una
sección clara, oscura o verde. Alto reservado por CSS: 120 px en móvil y 200 desde `md`, sin saltos ni JavaScript. Pesa
unos 6 KB y las pruebas lo limitan a 15 (va en cada HTML prerenderizado).

- **Dosel:** tres capas de `<pattern>` **sin `viewBox`**: la tesela se repite a tamaño real y `x="50%"` la centra, así
  que al cambiar el ancho se recorta por los lados y nunca se estira. Cada tesela empieza y termina a la misma altura y
  sus lomas suman su ancho (una prueba lo comprueba: si se edita un trazado y no cuadra, se ve un salto). En móvil la
  capa se escala a 0,6 y se ensancha 4 px (sin ellos, el redondeo deja una línea de cielo a la derecha).
- **Figuras** (sol, aves, palmas, ceiba, maloca): un `<svg>` cada una, de tamaño fijo, anclado abajo y colocado en
  porcentaje dentro de una caja centrada de 72 rem. Solo hay dos tamaños; el sol nunca crece (34 / 68 px). En móvil van
  a 0,6 salvo el sol, la palma y la ceiba (108 px de caja, para que no domine a 320). El orden del DOM es el apilado.
- **Maloca:** el techo es la silueta (cono ojival de costados llenos, sin pared ni entrada) con trazos cortos en
  hileras desfasadas; si convergieran en la punta se leería como una carpa. Se dibuja después del dosel frontal y lleva
  una loma en cada esquina para unirse igual a cualquier ancho. **En un mismo `<path>`, todos los contornos van en el
  mismo sentido**: uno invertido deja un hueco donde se solapan.

## Franja de asociados

Una sola, igual en todas las páginas (también la 404, Privacidad y Gracias) y en los dos idiomas: `Asociados`
(`app/layout/Asociados.tsx`) la monta `RootLayout` entre `<main>` y el pie. Va fuera del `<footer>`: es una sección
clara con su propio foco (achiote, el global), mientras que el pie es la información del sitio sobre huito. Diseño
«B · Franja sobre el footer» (Claude Design): fondo arena clara, borde superior `huito/14` y uno inferior `huito/20`
que la separa del cielo del paisaje.

- **Datos** (`content/asociados.ts`, sin idioma): `{ id, nombre, url, logo? }`. Los rótulos van en
  `common.asociados` (es/en). `content/asociados.test.ts` exige ids únicos, URL https y, si hay logo, que el archivo
  exista.
- **Según la cantidad:** sin asociados la franja no existe; con 1, una fila (rótulo, rombo y título a la izquierda y
  el enlace a la derecha desde `lg`; en `md`, rótulo sobre título; apilado en móvil); de 2 a 4, una rejilla con las
  tarjetas del carrusel; desde 5 (`MIN_CARRUSEL`), un carrusel.
- **Enlace:** uno solo por asociado (logo o nombre y «Visitar sitio» juntos), en pestaña nueva con
  `rel="noopener noreferrer"`. **Sin `aria-label`:** el nombre accesible sale del contenido más dos piezas
  `sr-only` («:» y «, abre en una pestaña nueva»): «Tao Zen Family: Visitar sitio, abre en una pestaña nueva». Así
  contiene el texto visible tal cual y en orden (WCAG 2.5.3); con `aria-label`, axe marca
  `label-content-name-mismatch`. Chromium pone espacios antes de la puntuación («Family : Visitar»), que los lectores
  no leen. El enlace es `relative`: si no, esas piezas (absolutas) se escapan de la pista del carrusel y ensanchan la
  página.
- **Logo:** mientras no exista, el nombre en Fraunces (sin recuadro; con un asociado, alineado con el rótulo). Con
  `logo`, un `<img alt="">` en la misma caja (220 × 64 en la fila; 72/80 px de alto en las tarjetas), con
  `object-contain`; el nombre queda solo para lectores. Para añadirlo:
  - **SVG:** copiarlo a `public/asociados/<id>.svg` y declarar `logo: { src, ancho, alto }` (medidas del `viewBox`).
  - **PNG transparente:** copiarlo a `assets-src/asociados/<id>.png`, añadir un trabajo a `JOBS` en
    `scripts/images.mjs` (salida `public/asociados/<id>`, ancho 440: el doble de la caja; sin `grade`), ejecutar
    `pnpm images asociados` y declarar `/asociados/<id>-440.webp` con sus medidas.
- **Carrusel:** pista con desplazamiento nativo e imán (`overflow-x-auto`, `snap-x snap-mandatory`, `snap-start` en
  cada tarjeta). Visibles: 2 en móvil, 3 desde `md` y 5 desde `lg`; los fija el CSS (`basis`) y `medir()` los lee del
  DOM (distancia entre las dos primeras tarjetas), así que no se duplican. Grupos = ⌈n / visibles⌉ y el último se
  alinea al final, que también es comienzo de una tarjeta. Se desliza con el dedo, la rueda o al tabular hasta una
  tarjeta oculta (el navegador la trae a la vista y el punto activo lo sigue: escucha `scroll`).
  - **Controles solo tras hidratar** (`useHydrated`) y si hay más de un grupo: sin JavaScript la pista es una lista que
    se desplaza (con su barra), y el número de grupos depende del ancho, que el HTML prerenderizado no conoce. Una
    pareja de flechas junto al título desde `md` y otra bajo la pista en móvil (el CSS oculta la que no toca).
  - **Flechas:** `aria-disabled` en los extremos, no `disabled` (no se pierde el foco). **Puntos:** `role="group"`,
    «Grupo n de total» y `aria-current` en el activo, que es un rombo ocre con borde achiote (el ocre solo da 2,0:1 sobre
    arena clara). 44 px en móvil, 32 desde `md`.
  - Nunca avanza solo. `scrollTo` con `behavior: 'smooth'`, o `'auto'` con «reducir movimiento».
- **Demo local:** `ASOCIADOS_DEMO=1 pnpm build` (en PowerShell, `$env:ASOCIADOS_DEMO='1'`) cambia
  `content/asociados.ts` por `asociados.demo.ts`: el real y cinco `[EJEMPLO]`, uno con nombre largo y otro con logo.
  Después hay que volver a construir sin la variable: `verify:build` falla si la franja publicada no es exactamente la
  de `content/asociados.ts` en cada página y en las dos 404.
- **Capturas:** `node scripts/capture-asociados.mjs --label <nombre> [--paginas home,proyectos,404] [--grupo2]` guarda
  en `.baseline/asociados/<nombre>/` la franja y el final real de cada página (es/en; 390, 768 y 1440) y mide
  desborde, áreas táctiles y axe.
- **Pruebas:** unitarias de los tres modos y del carrusel (`Asociados.test.tsx`, con la maqueta simulada);
  `e2e/asociados.e2e.test.ts` contra el build real (todas las páginas, nombre accesible calculado por Chromium, axe,
  foco, áreas táctiles, sin JavaScript) y, con `ASOCIADOS_DEMO=1 pnpm build && ASOCIADOS_DEMO=1 pnpm test:e2e
  e2e/asociados.e2e.test.ts`, el carrusel (flechas con teclado, puntos, tabulador, deslizamiento táctil, «reducir
  movimiento», sin avance automático, axe). Con la variable, `vitest.e2e.config.ts` lee los datos de la demo.

## Panel de accesibilidad

Panel propio (sin scripts de terceros) con: tamaño del texto (Normal · Grande · Muy grande), interlineado e interletrado
(Normal · Amplio), texto en negrita, alto contraste, saturación (Normal · Baja), resaltar enlaces y títulos, guía de
lectura y pausar animaciones, más «Restablecer configuración». El número de ajustes activos se ve en la pestaña y en el
pie del panel.

**Con todo en «Normal» el sitio es idéntico al de antes del panel** (salvo la pestaña): cada opción es un atributo
`data-a11y-*` en `<html>` y todos sus estilos cuelgan de él. Se comprueba píxel a píxel con
`node scripts/capture-a11y.mjs` (`--label antes` en `main`, `--label despues --ocultar-boton` en la rama y
`--comparar antes despues`, a 320, 390, 768 y 1440 px). Los cambios aprobados de «Normal» se declaran en
`DIFERENCIAS_ESPERADAS` del script, con su zona y su motivo, y se informan aparte; hoy, uno: a 320 px el logotipo del
encabezado mide 28 px de alto (32 antes), porque se montaba 4 px sobre el selector de idioma.

- **Datos** (`shared/a11y/preferencias.ts`): el modelo, la validación de lo guardado (lo desconocido se descarta), el
  JSON de `localStorage["ecoyai-a11y"]` (solo lo que difiere de «Normal»; con todo en «Normal» se borra la clave) y la
  traducción a atributos. Solo `localStorage`, siempre con try/catch: sin almacenamiento, las preferencias duran lo que
  la página.
- **Antes de pintar** (`shared/a11y/boot-script.ts`): script de `<head>`, antes del del intro, que pone los atributos y,
  con «Texto en negrita», el `<link>` de Inter 700 y Fraunces 600 (nadie más los descarga). Repite la lógica de
  `atributos()` en ES5; `preferencias.test.ts` comprueba que den lo mismo. `<html>` lleva `suppressHydrationWarning`.
- **Estado** (`shared/a11y/store.ts`, `useAccesibilidad`): en el servidor y al hidratar vale «Normal»; después, lo
  guardado. Sigue en vivo `prefers-contrast`, el tipo de puntero y los cambios de otras pestañas.
- **Panel** (`app/layout/PanelAccesibilidad.tsx`): pestaña fija en el borde derecho, abajo (16 px en móvil, 24 desde md;
  `scroll-padding-bottom` en `<html>` para que no tape el foco). Existe solo tras hidratar. Desde md es un `<dialog>` NO
  modal a la derecha (la página sigue visible y usable); en móvil, una hoja modal (`DialogoModal`). En los dos: foco al
  título, Esc cierra, el foco vuelve a la pestaña y «Atrás» del sistema cierra (`useDialogoEnHistorial`). Grupos
  `radiogroup` (flechas) e interruptores `switch`; objetivos ≥ 44 px; las palabras del panel no se parten y los grupos
  pasan a dos líneas si no caben.

Cómo actúa cada opción (`shared/styles/index.css`, «Panel de accesibilidad»; fuera de las capas, para ganar a las
utilidades solo cuando la opción está activa):

- **Tamaño**: `font-size` de `<html>` al 115 % y 130 % (respeta el tamaño del navegador). Todo está en rem salvo los
  rótulos del mapa, que son unidades del SVG y crecen con él.
- **Interlineado** (1,8; 1,3 en títulos; 2 em entre párrafos) e **interletrado** (0,12 em y 0,16 em entre palabras; los
  antetítulos con más espaciado lo conservan): valores de WCAG 1.4.12.
- **Texto ampliado** (tamaño, interlineado, interletrado o negrita): el texto se guiona y una palabra que no cabe se
  parte, así ninguna tarjeta ensancha la página; el hero de Inicio deja de tener alto fijo y sus marcas (Explora,
  Reproducir, Putumayo · Colombia) pasan a una rejilla; bajo md, el logotipo del encabezado pasa al flujo.
- **Negrita**: 700 (600 en Fraunces). **Resaltar enlaces y títulos**: subrayado y contornos con el color del propio
  texto; no cambian ningún tamaño.
- **Saturación baja**: `filter` solo en `<main>`, la franja de asociados, el pie y los diálogos modales de la página
  (nunca en `<html>` ni `<body>`: rompería la cabecera fija).
- **Alto contraste**: redefine los tokens de color en `<html>` (Tailwind los usa como `var(--color-…)`, también con
  opacidad); el texto y los bordes con opacidad pasan a color pleno y los velos sobre fotos se refuerzan. Se activa solo
  con `prefers-contrast: more` salvo que el visitante lo apague en el panel (esa elección se guarda).
- **Pausar animaciones** = movimiento reducido: `prefersReducedMotion()` (`shared/lib/reduced-motion.ts`) lee también
  `data-a11y-pausa`, la variante `motion-reduce:` y los bloques de CSS valen también con el atributo, y el script del
  intro no lo muestra. Videos de Inicio y Eventos sin reproducción automática; si se activa con uno en marcha,
  `alCambiarPausa` lo detiene, igual que el avance automático del carrusel de Inicio.
- **Guía de lectura** (`app/layout/GuiaLectura.tsx`): banda decorativa que sigue al puntero. Solo con ratón o lápiz
  (`(hover: hover) and (pointer: fine)`): en táctil no se ofrece ni cuenta, aunque se haya guardado en otro dispositivo.

Pruebas: `shared/a11y/preferencias.test.ts`, `PanelAccesibilidad.test.tsx`, `GuiaLectura.test.tsx`,
`reduced-motion.test.ts` e `e2e/accesibilidad.e2e.test.ts` (el panel; cada opción y todas a la vez en todas las páginas,
sin desborde horizontal y con axe; los héroes y el encabezado sin contenido bajo el encabezado, cortado ni solapado).

## Cómo añadir una página

Ejemplo real: la página **Contacto** (`/contacto/` · `/en/contact/`).

1. Si tiene contenido propio, crea la feature (ver abajo); `contacto` no la tiene todavía.
2. `src/pages/ContactoPage.tsx`: ensambla secciones de `features/*` y `shared/*` (aquí `ProvisionalPage`, que es `PageIntro` + `SoonNotice`).
   La página no pone `<main>` (lo pone `RootLayout`) y su único `<h1>` es el título.
3. `src/app/routes/contacto.tsx`: el módulo de ruta, que renderiza la página.
4. Fila en `ROUTES` (`src/shared/i18n/routes.ts`) con el slug en español y en inglés (con barra final), la clave en
   `MODULES` (`src/app/routes.ts`) y, si va en el menú, en `NAV_KEYS` (con su entrada en `common.nav`).
5. `meta.pages.contacto` (título y descripción) en `content/es/meta.ts` y `content/en/meta.ts`. El typecheck lo exige.
6. Añádela al mapa de páginas de `src/app/site.test.tsx` y a `h1Of` de `test/post-build/verify-build.test.ts`.
7. `pnpm check`: tabla de rutas, enlaces, anclas, h1 único, HTML generado y extremo a extremo.

## Cómo añadir una feature

1. Crea `src/features/<dominio>/components/`. ESLint **lee las carpetas de `src/features`** para aplicar la regla «una
   feature no importa de otra»: no hay que registrarla a mano.
2. Crea su contenido: `src/content/es/<dominio>.ts` (define el tipo) y `src/content/en/<dominio>.ts`
   (`satisfies typeof es<Dominio>`). Súmalos en `src/content/{es,en}/index.ts` (nuevo espacio de nombres).
3. Escribe una prueba de humo `src/features/<dominio>/<dominio>.test.tsx` con `renderAt` (`test/render.tsx`).

## Página Nosotros (Fase 3)

`features/nosotros/components/`: un componente por bloque (`NosotrosHero`, `SectionNav`, `Historia`,
`MisionVision`, `Valores`, `Equipo`) ensamblados por `Nosotros.tsx`. Piezas reutilizables
nuevas en `shared/ui`: `SubTitle` con numeración (`n="01"`) y
`PatternZone` (patrón lateral; ver «Patrón lateral» más abajo).

- **Anclas** (iguales en es y en): `#historia`, `#mision`, `#valores`, `#equipo`. El marco legal se retiró del sitio por decisión de los stakeholders (su texto queda en el historial de git).
- **Barra interna** (`SectionNav`): `<nav>` con enlaces `<a href="#id">` (no pestañas: todas las secciones están visibles).
  Fija bajo el encabezado desde `md` (`top: var(--header-h)`), en el flujo y desplazable en móvil con un velo en el borde
  derecho. Marca la sección actual con `aria-current="location"` (IntersectionObserver en un efecto; el HTML estático no
  marca ninguna). `--header-h` y `--sectionnav-h` (`index.css`) deben coincidir con el alto real del encabezado y de la
  barra; `.anchor-section` los usa en `scroll-margin-top` (una e2e lo comprueba).
- **Patrón lateral**: en Nosotros hay una zona, Historia–Misión–Valores (el bloque oscuro de Equipo
  queda fuera y cierra la página, separado del pie por una línea ocre). La barra interna fija no lleva patrón.
- **Hero**: la foto es la imagen principal (`fetchPriority="high"`, sin lazy, `srcset`/`sizes`); React emite su preload en
  el `<head>` a partir del propio `<img>` (no se declara aparte, para que no diverjan). Los velos de `index.css`
  (`.page-hero-velo-*`, en `PageHero`) mantienen el contraste AA del texto en todos los anchos (medido sobre la foto).
- **Valores**: siete tarjetas sin numeración ni imagen, en rejilla de 1 → 2 → 4 columnas; desde 520 px la última ocupa
  dos columnas, así que no queda ninguna celda vacía (2 columnas: 4.ª fila; 4 columnas: 2.ª fila = 1 + 1 + 2).
- **Retratos de la junta**: tres tarjetas con foto **4:5** (todas iguales), decorativa (`alt=""`, `aria-hidden`: el nombre
  va justo al lado). 72 px de ancho a la izquierda hasta `md`; desde `md`, rejilla de 3 columnas a todo el ancho. Van en
  4:5 y no en 3:2 porque el original de Juanita (9:16, rostro muy cerca) en 3:2 perdía el cabello o el mentón, y el de
  María dejaba de ser medio cuerpo, como pidió la organización.
  `features/nosotros/retratos.ts` asocia cada `members[].id` con sus derivados y su punto focal (`object-position`).
  Debajo de la foto quedan las iniciales: se ven si `available: false` o si la imagen no carga.
  Originales en `assets-src/nosotros/junta/` y derivados con `pnpm images junta` (grado `serie`, sin ampliar). El de
  María es ya el recorte a medio cuerpo (desde algo por encima de la cabeza hasta la cintura, 444×555, en PNG para no
  comprimirlo dos veces) de la foto de cuerpo entero que entregó la organización.
- **Imágenes**: derivados de `pnpm images` en `public/nosotros/` (hero, río Putumayo y el Taita). Las tarjetas de Misión y
  Visión no llevan foto; solo el rombo ocre decorativo que las une.

## Patrón lateral (`PatternZone`)

Franjas con el patrón geométrico de Figma en los márgenes de las **zonas de fondo claro** (arena, arena clara, cálido,
crema). Una sola pieza: `shared/ui/PatternZone.tsx`; los estilos (`.patron-lateral`, que usa el azulejo
`shared/styles/patron-lateral.svg` como máscara con `-webkit-mask-image`) y el color (`--color-patron`) están en
`shared/styles/index.css`.

**Activarlo en una sección nueva** (explícito, nunca automático):

```tsx
import { PatternZone } from '@/shared/ui/PatternZone'

// Una sección clara: la propia sección es la zona.
<PatternZone as="section" id="x" className="bg-crema px-6 py-28">…</PatternZone>

// Varias secciones claras consecutivas (aunque tengan fondos distintos): una sola zona, franjas continuas.
<PatternZone>
  <SeccionClara1 />
  <SeccionClara2 />
</PatternZone>
```

Reglas: **solo** sobre fondos claros; una sección oscura (huito, noche, chagra), una foto, el hero o el degradado de
transición del hero de Inicio quedan **fuera** de la zona (dos zonas separadas si hay una oscura en medio). La zona
cubre su contenedor entero, sin fundido vertical y sin fondo propio (deja ver el de cada sección). Solo desde 1280 px
(`xl`), en el margen (≥ 64 px frente a 40 px de franja), con el contenido en `max-w-6xl`, `aria-hidden`, sin eventos de
puntero y oculto al imprimir. Queda por debajo de la barra interna fija (`z-20`) y del encabezado (`z-50`).
Una e2e («patrón lateral») lo comprueba en todas las páginas a 1280, 1440 y 1920 px.

Dónde está hoy: Nosotros (Historia–Misión–Valores), Inicio («¿Qué es ÉCOYAI?» y «Explora»),
la introducción y la memoria de Eventos, y el aviso `SoonNotice` de Proyectos, Colaborar y Contacto, y la cabecera y las fotos de la Galería. La 404
es toda oscura y no lleva patrón; Eventos tampoco mientras no tenga introducción ni fotos.

## Texto justificado (`justificado`)

Clase explícita (`@utility justificado` en `shared/styles/index.css`): `text-align: justify`, `hyphens: auto`,
`hyphenate-limit-chars: 10 5 5` (con el prefijo `-webkit-` para Safari: solo parte palabras de 10 o más letras, con al
menos 5 a cada lado; en la prueba visual salen ~1 corte cada 4–5 líneas) y `text-wrap: pretty`, **solo desde `md`**; por debajo
(móvil) el texto queda a la izquierda. El guionado usa el `lang` de cada página (es/en). **No es una regla global sobre `p`**
(esa regla desalineó el eyebrow de Colaborar); un test (`shared/styles/justificado.test.ts`) falla si el justificado aparece
fuera de la utilidad.

**Cómo se aplica:** con el componente `<TextoCorrido className="…">{texto}</TextoCorrido>` (`shared/ui/TextoCorrido.tsx`), que
pone la clase y **envuelve los nombres propios en `<span class="hyphens-none">`** al renderizar, para que nunca se partan
(Victoriano, Piaguaje, Yaiguaje, ÉCOYAI, Asëcoyai, Zio Bain, Putumayo, Siona, Mocoa; lista `NOMBRES_PROPIOS`). Los textos de
`src/content` quedan limpios, sin marcas. Un nombre nuevo se añade a esa lista.

**Qué textos la llevan** (solo párrafos de texto corrido con medida suficiente): los párrafos de cuerpo de Historia (no su
primer párrafo, la entradilla grande en serif: a ese tamaño deja espacios amplios), las descripciones de Misión y Visión, el
párrafo largo de «¿Qué es ÉCOYAI?» y el texto de Proyecto de Inicio. Nunca en: títulos, etiquetas o eyebrows, entradillas
destacadas en serif, citas (el banner del propósito), pies de foto, botones, enlaces, insignias, textos centrados (Colaborar),
el hero ni tarjetas estrechas donde se verían huecos (Valores, perfiles de la junta, texto del Taita, la frase corta de
«¿Qué es ÉCOYAI?»). Si los stakeholders lo piden también en móvil, basta quitar el `@media` de la utilidad.

## Página Salud y medicina tradicional

`features/salud/components/`: `Salud.tsx` ensambla `PageHero` (de `shared/ui`, el mismo hero que Nosotros, con
`size="long"` para el título largo), `Llamado`, `Practicas`, `Cuidados` + `Protocolo` (una sola zona con patrón lateral) y
`Solicitar`. Contenido: `t.salud` (`content/{es,en}/salud.ts`); el protocolo de preparación y salud lo valida la
organización antes de publicar. Sin textos entre corchetes (un test lo impide).

- **Acordeón de prácticas** (`Practicas`, sobre `shared/ui/Disclosure`): siempre una sola abierta (la primera al cargar, también en
  móvil); la abierta no se puede cerrar (`aria-disabled`, patrón de WAI-ARIA) y lleva un rombo de estado en vez de «−». Toda la
  fila es el botón (≥ 44 px, `aria-expanded`, `aria-controls`). En escritorio la imagen y su pie (texto normal) van a un lado y
  cambian con un fundido (sin transición con movimiento reducido); en móvil la imagen va dentro del panel abierto.
  **Sin JavaScript todas las prácticas salen abiertas** con su imagen: el HTML y el primer render del cliente usan `'all'` y
  un `useLayoutEffect` pasa a una sola abierta antes de pintar (mismo patrón que el intro). El **protocolo** es un acordeón
  que se puede cerrar y sale abierto sin JavaScript.
- **Justificado:** solo los dos párrafos de «El llamado» (`TextoCorrido`); Seguridad, prácticas y protocolo van a la izquierda.
- **Imágenes** (`features/salud/images.ts`): hero, llamado (maloca, 893×1600; ver «Fotos verticales con logos») y 4 prácticas (4:5);
  las 6 están activas (originales en `assets-src/salud/`, derivados en `public/salud/`).
  El hero es decorativo (`alt=""`); la del llamado y las prácticas llevan `imageAlt`/`imageAlts` en `content/{es,en}/salud.ts`
  (en el acordeón de escritorio solo la imagen visible lleva alt). Si falta alguna (`available: false`) se ve
  `ImagePlaceholder`. `pnpm images` aplica un **grado de color** (`GRADES` en `scripts/images.mjs`, sin tocar los originales):
  `rio` (solo este hero: la foto del río es oscura y con `selva` no se reconocía; más brillo, viñeta suave y algo de calidez;
  el hero usa además `object-[20%_center]` en pantallas estrechas para que se vea la orilla y, de 1024 a 1279 px, encuadre abajo y `brightness-90` por contraste) y `serie`
  (prácticas: ajuste leve; la del llamado va sin retoque). Recortes: hero (el río) girado 1° y recortado solo
  lo necesario para quitar los bordes del giro (1260×936, no se amplía). Pesos máximos: hero 1260 px ≈ 38 KB; las prácticas ≤ 150 KB (a 900 px; la práctica 3,
  una foto ruidosa, usa `denoise`).
- **Formulario** (`Solicitar`, `SolicitudForm`): Netlify Forms con interruptor `VITE_FORMS_ENABLED`; ver
  [ADR 0009](./adr/0009-formularios.md). Rutas `/gracias/` (`/en/thank-you/`) y `/privacidad/` (`/en/privacy/`) fuera de
  `NAV_KEYS` y con `noindex` (`NOINDEX_ROUTES`).

## Fotos verticales con logos

La foto de «El llamado» (Salud) y la de «¿Por qué es importante…?» (Proyectos) se publican **tal como las entregó la
organización** (decisión de los interesados): 893×1600, con sus logos incrustados y sus colores. Sin recorte, sin grado
de color y sin nada superpuesto por código.

- **Derivados** (`fiel: true` en `scripts/images.mjs`): solo cambio de tamaño y formato, directo del original a WebP
  (calidad 86, `smartSubsample`), con su perfil ICC (sRGB) y sin ampliar: 480 y 893 px. La ruta general no sirve aquí:
  sus búferes intermedios vuelven a comprimir y descartan el perfil. Medido contra el original, la media de cada canal
  cambia 0,17 niveles de 255 como máximo. Pesos: 480 px ≈ 96 KB; 893 px, entre 262 y 305 KB.
- **Caja:** `aspect-[893/1600]` (la proporción exacta; 9:16 sería 0,5625 y no 0,5581), así que `object-cover` no recorta.
  Mide 360 px de ancho como máximo (360×645), para que quepa entera en una pantalla de 768 px de alto. Va centrada en
  su columna (en una sola columna, en la página); en Proyectos, en escritorio, la ficha de la lengua tiene su mismo ancho
  y alineación.
- **Texto alternativo:** describe solo la escena; los logos son parte de la imagen.

El retrato del Taita que ocupaba antes «El llamado» ya no se publica; su original está en la historia de git.

## Página Proyectos (lengua Siona)

`features/proyectos/components/`: `Proyectos.tsx` ensambla `PageHero` (con la línea de estado como `children`), `PorQue`, `Iniciativa`,
una zona clara con `Resguardos` + `Compromiso` y `Llamado`. Contenido: `t.proyectos.items` (`content/{es,en}/proyectos.ts`).

- **Modelo para varios proyectos.** `t.proyectos.items` es una LISTA (cada proyecto con su `slug`); `ProyectosPage` muestra
  `items[0]`. Los componentes reciben el proyecto como dato (`<Proyectos project={…} />`), así que cuando llegue un segundo
  proyecto `/proyectos/` podrá pasar a ser índice y cada proyecto tendrá su ruta sin reescribir componentes (el índice
  NO está construido). Título y descripción para buscadores salen de `items[0].meta`.
- **Línea de estado del hero.** Sale del contenido (`hero.estado.items`) y `hero.estado.visible` la oculta entera con un solo
  cambio. Hoy es `false` hasta que la organización confirme los estados (ver known-issues).
- **Zonas con patrón lateral.** «Por qué» (sola) y «Resguardos» + «Compromiso» (una sola `PatternZone`); la iniciativa
  (oscura), el hero y el llamado quedan fuera.
- **Justificado:** solo los dos párrafos de «Por qué» y la entradilla de «Compromiso» (`TextoCorrido`). La ficha, las tarjetas,
  las referencias y la entradilla serif de la iniciativa van a la izquierda.
- **Resguardos y cabildos: datos.** Municipios, resguardos y cabildos son nombres propios y van una sola vez en
  `content/territorio.ts` (`PRESENCIA` por `slug`, en el orden en que se muestran). En `content/{es,en}` solo están los
  rótulos, las palabras de los conteos (se calculan, `conteo.ts`) y los textos del mapa. Añadir un resguardo o un
  cabildo es añadir su nombre a esa lista.
- **Lista.** Un `Disclosure` por municipio: uno abierto a la vez y todos cerrados al cargar. El HTML sale con todos
  abiertos (sin JavaScript se ve la lista completa) y se cierran tras hidratar, antes de pintar.
- **Mapa** (`MapaPutumayo`, SVG inline, < 26 000 bytes). `role="img"` con nombre y descripción, sin nada enfocable. Según
  el ancho de su contenedor (consulta de contenedor, 520 px) muestra los 13 nombres, el del río y el mapa de ubicación, o
  solo los 4 destacados (y entonces recorta el margen izquierdo). Los bordes son del color del fondo; el municipio
  abierto lleva `chagra-oscura` y contorno ocre con filo huito.
- **Vinculación** (`usePunteroMapa`). El ratón sobre un municipio destacado o su nombre abre su panel tras 150 ms; el clic
  o el toque, al momento, y además desplazan lo mínimo hasta el panel (sin animación con movimiento reducido). El mapa
  nunca cierra. Es un atajo de puntero: el teclado usa la lista.
- **Geometría.** `pnpm mapa` (`scripts/mapa.mjs`) genera `mapa-geo.ts` desde `assets-src/mapa/` (fuentes, descarga y
  licencias en su README): límites del DANE (MGN 2025, CC BY 4.0), río de OpenStreetMap (ODbL) y contorno de Natural
  Earth. El crédito bajo la leyenda (`LeyendaMapa`) lo exigen las dos primeras licencias: **no quitarlo**.
- **Rótulos** (`mapa-rotulos.ts`, a mano, en unidades del `viewBox`): cada nombre va dentro de su municipio o fuera con
  línea guía. Si se regenera la geometría o cambia un nombre o una fuente, `e2e/mapa.e2e.test.ts` comprueba en el
  navegador que ninguno se salga, se corte, se solape o tape el río, y que cada guía salga de su municipio.

### Fichas de «Nuestro compromiso»

Cada tarjeta es entera un botón que abre su ficha (`FichaDialogo`). Los datos (`compromiso.refs[].ficha`: línea, resumen,
audio, transcripción y documentos) y los rótulos comunes (`t.proyectos.fichas`) están en `content/{es,en}/proyectos.ts`.
Los textos están aprobados: no se editan sin visto bueno, y la transcripción es el guion del audio.

- **Sin JavaScript.** El HTML prerenderizado trae cada tarjeta como enlace directo al PDF; el botón aparece tras
  hidratar (`useHydrated`).
- **Diálogo.** `shared/ui/DialogoModal` y `shared/hooks/useDialogoEnHistorial`, las mismas piezas que el visor de la
  Galería: foco atrapado, Esc, foco de vuelta a la tarjeta y «Atrás» del sistema cierra. Desde `sm`, ventana centrada de
  640 px; antes, hoja inferior casi a pantalla completa con «Cerrar» abajo. «Cerrar» está fuera de lo que se desplaza.
  Un clic en el fondo también cierra. Sin animaciones.
- **Documentos externos.** Pestaña nueva con `rel="noopener noreferrer"`; el nombre accesible lo dice. `enEspanol` pone
  el aviso «in Spanish» junto al botón; `pdf.texto` cambia el rótulo (el Decenio en español enlaza una versión resumida,
  la de FILAC). Sin `fuente` sale un solo botón: es el caso del Decenio en inglés, que lleva a la página de UNESDOC (con
  visor del documento completo) como «Read the document», sin «(PDF)». Los enlaces se verifican a mano, **no en CI** (ver known-issues).
- **Audio.** `<audio controls preload="none">`: no se descarga hasta reproducirlo y se pausa al desmontar la ficha. No
  lleva `<track>`: la alternativa textual es la transcripción. La nota «Voz generada con IA» va siempre bajo el
  reproductor.
- **Medios** (`public/audio/compromiso/<id>-<es|en>.mp3`, Git LFS, caché de 30 días): `pnpm audios "<carpeta>"`
  (`scripts/audios.mjs`) los recodifica a MP3 mono de 64 kbps, sin otros cambios; la tabla del script dice qué original
  es cada uno. **Los originales no se versionan.** Si se reemplaza un audio publicado, conviene cambiarle el nombre.
- **Pruebas:** `features/proyectos/fichas.test.tsx`, `e2e/compromiso.e2e.test.ts` (con `e2e/fixtures/audio-prueba.mp3`,
  porque CI no descarga LFS) y `verify:build`.

- **«Zio Bain» sin partirse.** El título del hero usa un espacio de no separación (`NBSP`, exportada por `content/es/proyectos.ts`);
  el `<title>` y la descripción para buscadores van en texto plano.
- **Imágenes** (`features/proyectos/images.ts`): hero (16:9, `selva`), retrato (893×1600, sin retoque), 3 tarjetas (4:3, `serie`) y fondo del
  llamado (16:9, `selva`), en `assets-src/proyectos/` (nombres y tamaños mínimos en ese archivo). Solo el retrato está activo
  (ver «Fotos verticales con logos»); las demás siguen `available: false`: se ve `ImagePlaceholder` sin texto. Al
  llegar: `pnpm images proyectos`, `available: true` y escribir `imageAlt` de las tarjetas (el hero y el fondo son decorativos).
- **Componentes compartidos nuevos.** `shared/ui/FillImage` (imagen que rellena su contenedor o marcador; la usan Salud y Proyectos,
  cada una con su `ImageSpec` en su `images.ts`) y `pageHeroImage` (de `PageHero`). `PageHero` tiene altura **mínima**, no fija: en móvil un
  texto largo hace crecer el hero en vez de quedar bajo el encabezado fijo.
- **Llamado a la acción:** el botón va a `pathFor('colaborar')` (Donaciones / Alianzas).

## Página Eventos

Maqueta: «Variante B · Tarjetas y memoria por año». `features/eventos/` y textos en `content/{es,en}/eventos.ts`; los datos
sin idioma (fechas, imágenes, enlaces) en `content/agenda.ts`. Un bloque sin texto aprobado no se muestra.

### Hero: cambios frente a la maqueta (aprobados)

|                                    | Maqueta                                     | Sitio                                                           |
| ---------------------------------- | ------------------------------------------- | --------------------------------------------------------------- |
| Altura en escritorio               | 680 px fijos                                | sigue al ancho: `clamp(31rem, 39.3vw, 42.5rem)` (566 px a 1440) |
| Video a la derecha (desde el 42 %) | desde 900 px                                | desde `xl` (1280 px); antes, video arriba y texto debajo        |
| Encuadre (`object-position`)       | `72% 35%` en escritorio, `70% 30%` en móvil | `33% center` en todos los anchos                                |
| Botón de pausa en móvil            | sobre el video                              | debajo del video, hasta `xl`                                    |

Otros ajustes aprobados desde `xl`:

- **Textura del panel de texto** (`.eventos-textura`, no está en la maqueta): sin ella, en pantallas anchas el bloque
  huito se veía plano y vacío, y otra foto competiría con el video. Es el motivo del patrón lateral con relleno uniforme
  (`shared/styles/patron-rombos.svg`) en ocre al 7 %, sin imagen raster, decorativa; se desvanece desde el 30 % del
  panel y termina donde empieza el video. El contraste del texto sigue muy por encima de AA.
- **Marca de agua del tigre** (`.eventos-tigre`, no está en la maqueta):
  desde 1440 px, detrás de los rombos, asomando por la izquierda y terminando 1 rem antes del texto (su contraste no
  cambia). SVG de 13 KB (`node scripts/tigre-marca.mjs` lo genera desde `favicon.svg`); la imagen se declara dentro de
  la media query, así que por debajo de 1440 px no se pide. Interruptor `MARCA_TIGRE` (opción de diseño).
- **Borde izquierdo del video** (`.eventos-velo`): degradado de varios pasos (6,5 rem) cuya pendiente llega a cero. El
  lineal de la maqueta dejaba una franja clara visible donde terminaba.

**Por qué.** La cámara se desplaza: en el bucle, las tres bailarinas ocupan del 6 % al 89 % del ancho del video. Con
680 px de alto a 1440 solo se veía el 69 % y siempre quedaba cortada alguna. La organización prefiere verlas completas a
conservar la altura. Por eso la caja del video nunca es más estrecha que ~3:2 (`aspect-[3/2]` en móvil, 16:9 desde
`md`). Además, con la maqueta a todo el ancho el `72%` horizontal no tenía efecto, y dentro del video el botón tapaba a
una bailarina en móvil. La e2e «Eventos · encuadre del hero» lo comprueba de 320 a 1920 px. **Si cambia el fragmento
del video, hay que volver a medir esa franja** y ajustar `.eventos-encuadre` y la prueba.

### Agenda (próximos eventos)

- **Datos:** `content/agenda.ts` (id, `fecha` ISO con año, `fechaFin`, `imagen`, `enlace`) y, por idioma,
  `agenda.items[id]` en `content/{es,en}/eventos.ts`; el typecheck exige los textos en los dos. Para publicar un evento:
  añadirlo en esos tres archivos.
- **Columna:** todas las secciones usan la del texto del hero (`max-w-6xl` con el `px-6` dentro).
- **Vencidos:** un evento es «próximo» hasta que termina su último día en `America/Bogota`. El prerender filtra con la
  fecha del build (`__FECHA_BUILD__`, definida en `vite.config.ts`), el cliente usa esa misma en su primer render y
  justo después recalcula con el día real (`useHoy`), también al navegar. No hay script en `<head>`: sin JavaScript,
  o hasta que hidrata, un evento vencido desde el último despliegue sigue visible (la insignia lleva el año).
- **Fechas:** la insignia es visual; la fecha completa va para lectores de pantalla dentro del mismo `<time datetime>`.
  En eventos de varios días la insignia (primer día) es decorativa y el intervalo se ve en la tarjeta en formato
  compacto (`intervalo` en `features/eventos/agenda.ts`), con un `<time>` por extremo.
- **Imagen opcional:** sin ella (o con `available: false`) no hay bloque de imagen y la insignia encabeza el texto.
- **«Más información»:** el `enlace` del evento o, si no tiene, Contacto.
- **Build de demostración, solo local:** `EVENTOS_DEMO=1 pnpm build` (en PowerShell, `$env:EVENTOS_DEMO='1'`) sustituye
  `features/eventos/fuente.ts` por `fuente.demo.ts` (ejemplos marcados `[EJEMPLO]`). Después hay que volver a
  construir sin la variable. `verify:build` falla si un ejemplo llega al build.

### Memoria, llamado y separador

- **Memoria** (`content/agenda.ts` → `MEMORIA`; pie y texto alternativo en `memoria.fotos[id]`): del año más reciente al
  más antiguo, hasta 6 fotos por año (4 en móvil, en 2 columnas, sin carrusel). Las fotos no son enlaces; hay un solo
  enlace a la Galería. Sin fotos, la sección entera no se muestra. Las fotos **no** salen solas de los eventos pasados.
- **Llamado** (verde chagra): todo el texto en crema al 100 % (`SubTitle light="full"`), botón `sobreChagra` con borde
  pleno y un hover que oscurece, y foco crema (`.sobre-chagra`): el 70 % de opacidad, el hover de `ghost` y los focos
  achiote u ocre no llegan a AA sobre chagra. La frase se oculta mientras no esté aprobada.
- **Sin introducción**, una fila de rombos (`.eventos-separador`) separa el hero de la agenda, ambos huito.

## Página Galería

Maqueta: «A · Mosaico editorial». `features/galeria/` y textos en `content/{es,en}/galeria.ts`; `GaleriaPage` ensambla
cabecera (`GaleriaHero`), fotos (`Fotos`) y llamado (`Llamado`). La bajada de la cabecera y la frase del llamado dependen
de la organización y, vacías, no se muestran. El pie es el global.

### Datos

- `content/galeria.ts`: lo que no depende del idioma (`id`, `archivo`, `tema`, `anio?`, `evento?`, `ancho`, `alto`), en el
  orden de publicación, y las cinco fotos del collage (`COLLAGE`; con menos de cinco no hay collage). No importa nada: lo
  carga también Node (`pnpm images galeria`).
- Por idioma: `fotos[id]` (`alt` obligatorio; `pie` y `lugar` solo si la organización los entrega) y `eventos[id]`. El
  typecheck exige las entradas en los dos. Lo que falta se omite: no se inventan pies, lugares ni años.
- Sin ninguna foto, la cabecera va sin collage y un aviso lleva a Eventos.
- `features/galeria/fuente.ts` es la única entrada de datos. `GALERIA_DEMO=1 pnpm build` la cambia por
  `fuente.demo.ts` (19 ejemplos marcados `[EJEMPLO]`, con imágenes ya publicadas; sirve para ver años, evento y
  «Cargar más»). Solo local: `verify:build` falla si un ejemplo llega al build.

#### Añadir una foto

1. Copia el original a la carpeta de originales y añade su nombre en `GALERIA_ORIGINALES` (`scripts/images.mjs`).
2. Añade la fila en `content/galeria.ts` y los textos en los dos idiomas (el inglés, con ortografía estadounidense).
   `ancho` y `alto` son los de la versión grande: el script falla si no coinciden y los muestra.
3. `pnpm images galeria "<carpeta de originales>"` y versiona los derivados de `public/galeria/` (Git LFS).

#### Originales y derivados

Los originales **no se versionan** (ni en LFS). Hoy están en el equipo de desarrollo:

```
C:\Users\jhons\OneDrive\Documents\Freelance\Seguimiento\Imágenes\galeria-originales\
```

```
pnpm images galeria "C:\Users\jhons\OneDrive\Documents\Freelance\Seguimiento\Imágenes\galeria-originales"
# o con la variable de entorno GALERIA_ORIGINALES y `pnpm images galeria`
```

Se nombran con extensión: de `29a`, `30a`, `33a` y `34a` hay además un `.webp` retocado que no se usa, y la subcarpeta
`optimizadas_webp` tampoco (se comprimiría dos veces). Grado `serie`, sin ampliar. De cada foto salen
`-400.webp` y `-800.webp` (la de 800 no pasa de 150 KB) para la cuadrícula y `-grande.webp` (lado mayor de 1600 px como
máximo) para el visor. Con los originales de hoy, de 1280 px como mucho, en pantallas de alta densidad el visor se ve
algo suave. Solo `pnpm images galeria` los genera: `pnpm images` sin argumento no los toca.

### Mosaico

Dos columnas, tres desde `lg`, con la proporción real de cada foto. Cada una va a la columna más corta
(`mosaico.ts`, función pura; si dos columnas difieren 24 px o menos, gana la izquierda), con posición absoluta calculada
a partir de las alturas medidas (`useMosaico`). El DOM conserva el orden de publicación, así que lectura y Tab van de
arriba abajo; no son filas estrictas. Las fotos que añade «Cargar más fotos» (tandas de 12) no mueven las anteriores.
No usa columnas CSS (su orden es por columnas) ni filas diminutas de CSS Grid. Sin JavaScript es una rejilla normal.

### Filtros y URL

- `?tema=<tema>&anio=<año>` o `?evento=<id>`, iguales en es y en. Con evento conocido el año se ignora; un tema o un
  evento desconocidos se ignoran; un año sin fotos muestra el estado vacío y aparece en el selector. Sin fotos con año o
  evento no hay selector.
- `shared/lib/galeria-url.ts` lee y escribe la URL. Para enlazar desde otra página: `enlaceGaleria(lang, filtro)`
  (con filtro añade `#fotos`). Ninguna página lo usa todavía.
- Filtrar **reemplaza** la entrada del historial, sin mover la página ni el foco, y anuncia el contador (nunca al
  cargar). Quita el `#ancla`: React Router desplaza hasta ella **aun con `preventScrollReset`**.
- Toda navegación que sea solo de la interfaz lleva el estado de `shared/lib/navegacion.ts` (`enSitio`) para que
  `FocusOnNavigate` no mueva el foco. El selector de idioma conserva los parámetros (los añade tras hidratar).
- Sin JavaScript los filtros se ocultan (`<noscript>`) y se ven todas las fotos.

#### Sin salto al entrar con un filtro

El HTML prerenderizado trae todas las fotos y el filtro solo puede aplicarse tras hidratar. Un script mínimo en
`<head>` (`shared/lib/galeria-boot.ts`), **solo en la Galería y solo si la URL trae `tema`, `anio` o `evento`**, marca
`<html data-filtro-pendiente>`: quedan con `visibility: hidden` el contador, la cuadrícula **y lo que va debajo (llamado
y pie)**. `Fotos` quita la marca en un efecto de maquetación, con el filtro ya pintado; a los 1,5 s se quita en
cualquier caso. Ocultar solo contador y cuadrícula no bastaba: al acortarse la lista, el llamado subía a la pantalla y
el CLS seguía en 0,61. Hoy es menor de 0,01 y una e2e exige menos de 0,1 (a 1440 y 390 px, con y sin `#fotos` y con y
sin movimiento reducido: sin desplazamiento suave el salto era mayor). `galeria-boot.test.ts` comprueba que el script
y `leerFiltro` entienden lo mismo.

### Visor

`<dialog>` modal (`components/Visor.tsx`, sobre `shared/ui/DialogoModal`): foco atrapado, Esc, ← →, botones y deslizar; «Foto X de Y», pie (si lo hay) y
«tema · lugar · año o evento». Recorre en círculo **todas las fotos del filtro**, también las de tandas sin cargar.

- **Historial** (`useVisor`, sobre `shared/hooks/useDialogoEnHistorial`; sin URL por foto): abrir añade una entrada, cambiar de foto la reemplaza y cerrar retrocede,
  así que «Atrás» cierra el visor sin salir de la página. Se atienden `cancel` y `close` porque Android puede cerrar un
  diálogo modal sin tocar el historial.
- Al cerrar, el foco vuelve a la miniatura **que lo abrió**.
- **Deslizar** (`useDeslizar`) se ignora con dos dedos o con la página ampliada.
- Precarga la anterior y la siguiente, salvo con `saveData` o `slow-2g`/`2g`/`3g` (`shared/lib/network.ts`).
- Sin animaciones. No amplía las fotos. `short:` (variante de Tailwind, altura ≤ 500 px) compacta las barras en un
  teléfono en horizontal.
- Sin JavaScript, y con Ctrl o clic central, la miniatura es un enlace a la versión grande.

### Pruebas

Unitarias en `features/galeria/` y `shared/lib/`; `e2e/galeria.e2e.test.ts` (orden, filtros, URL, CLS, visor, sin
JavaScript y axe) y `verify:build`. CI no descarga LFS: las e2e responden a `/galeria/*.webp` con una imagen generada del
tamaño declarado en `content`. «Cargar más» y el selector con opciones se prueban en las unitarias: las fotos publicadas
no llenan dos tandas ni tienen año o evento.

## Estado y datos

No hace falta librería de estado global.

| Estado                   | Dónde vive                                                   |
| ------------------------ | ------------------------------------------------------------ |
| Idioma                   | La URL; `LangFromUrl` lo entrega por contexto                |
| Intro (fase, saltar)     | `IntroProvider` en `shared/intro`, montado en `app/root.tsx` |
| Menú abierto             | Estado local de `SideNav` (la página activa sale de la URL)  |
| Carrusel (índice, pausa) | Estado local del carrusel                                    |
| Filtros de la Galería    | La URL (`?tema`, `?anio`, `?evento`)                         |
| Visor de la Galería      | El estado de la entrada del historial (`useVisor`)           |
| Ficha de Proyectos       | El estado de la entrada del historial                        |

## Estilos

Tailwind v4 con `@theme` en `src/shared/styles/index.css` es la fuente de verdad de los tokens. Hoy conviven dos
paletas (Huito y achiote, y las variables del hero/intro); **su consolidación va en la Fase 4**. Los estilos
globales de elementos (`body`, `p`…) van dentro de `@layer base` para no pisar las utilidades. Tailwind no
escanea `docs/` ni los `.md` (`@source not`).

## Prerender: reglas del código

React Router renderiza `root.tsx` y cada ruta **en Node al construir**, donde no existen `window`, `document`,
`sessionStorage`, `localStorage`, `navigator` ni `matchMedia`. Reglas:

- **Nada de esas APIs durante el render.** Solo dentro de efectos (`useEffect`/`useLayoutEffect`) o manejadores.
  El primer render del cliente debe producir exactamente el mismo HTML que el servidor (si no, React avisa de un
  desajuste de hidratación). Patrón: valor neutro en el render y valor real en un efecto
  (`useViewportHeight`, el carrusel, `IntroProvider`).
- **El HTML estático debe verse y usarse completo sin JavaScript**: nada de `inert` ni `aria-hidden` en el
  contenido (el único `inert` es el del menú lateral cerrado, que necesita JS para abrirse).

### El intro

Requisitos y cómo se cumplen:

| Requisito                                                             | Solución                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visitante nuevo **en la portada**: intro sin parpadeo previo del hero | Un script mínimo y bloqueante en `<head>` (`shared/intro/boot-script.ts`) marca `<html data-intro="active">` **antes del primer pintado**. El CSS oculta los elementos del hero y muestra el overlay (`[data-intro='active'] .intro-root`). |
| Solo si la sesión **empieza** en la portada (`/` o `/en/`)            | Si la primera página es otra (`/nosotros/`, una 404…), el script y `IntroProvider` marcan el intro como visto: al llegar luego a la portada no se muestra. Ambos usan `isHomePath` / la misma lista de rutas.                               |
| Ya visto en la sesión, o movimiento reducido: sin intro               | El script no marca nada; el CSS no muestra el overlay. Tras hidratar, `IntroProvider` confirma la misma decisión y retira el overlay del DOM.                                                                                               |
| El HTML estático no es `inert` ni `aria-hidden`                       | En el servidor y en el primer render del cliente la fase es `done` y `ready` es `false`. El overlay va en el HTML, pero con `display: none` por defecto.                                                                                    |
| Sin advertencias de hidratación                                       | Servidor y primer render del cliente son idénticos; la decisión (`sessionStorage`, `matchMedia`) se toma en un `useLayoutEffect`, antes de pintar. `<html suppressHydrationWarning>` cubre el atributo `data-intro` que añade el script.    |

Elegí un script en `<head>` y no solo un efecto de React porque el efecto corre después de hidratar, cuando el
visitante ya vio el hero: es la única forma de decidir antes del primer pintado con HTML estático. Límite: el
script también garantiza el tope de 4 s del velo, contado desde el primer pintado (`window.__introT0`): si React aún no
hidrató, el propio script marca el intro como visto y recorre `leaving` → `reveal` → `done` con los mismos tiempos. Al
hidratar, `IntroProvider` lee la fase de `data-intro` y continúa desde ahí, sin volver a mostrarlo. Sin intro también
con `navigator.connection.saveData` o `effectiveType` `slow-2g`/`2g`/`3g` (mismas condiciones en ambos).

### Videos de fondo

Tres piezas en `shared`: `useBackgroundVideo` (estado), `ui/BackgroundVideo` (el `<video>` decorativo) y
`ui/VideoToggle` (botón «Pausar» / «Reproducir», WCAG 2.2.2). El botón va aparte porque debe quedar por encima de los
velos y fuera de la capa del video (en la portada, esa capa se escala y se desvanece al desplazarse).

- El HTML prerenderizado lleva **solo el póster** (precargado): sin fuentes, sin `autoplay` y sin botón. Sin JavaScript
  no se descarga el video.
- Tras hidratar se carga y se reproduce, **salvo** con `prefers-reduced-motion`, `saveData` o `effectiveType`
  `slow-2g`/`2g`/`3g` (`shared/lib/network.ts`, la misma regla que el intro). En esos casos no se descarga hasta que el
  visitante pulsa «Reproducir».
- La etiqueta del botón sale de los eventos `play` y `pause` del video (un `play()` rechazado la deja en «Reproducir»).
  La pausa no se recuerda al salir de la página ni al cambiar de idioma.
- `onReady` se llama con `canplay`, si el video falla o si no se va a cargar; la portada lo usa para cerrar el intro.
- **Pruebas y Git LFS.** CI no descarga LFS (consume la cuota de ancho de banda), así que allí los medios de `public/`
  son punteros. Las e2e responden a `/video/*.{webm,mp4}` con `e2e/fixtures/video-prueba.webm` (unos 3 KB, en git
  normal: `.gitattributes` excluye `e2e/fixtures/` de LFS). Ninguna prueba debe depender del contenido de un archivo
  LFS. Para reproducir CI en local: tras el build, sustituye el archivo en `build/client` por su puntero
  (`git cat-file blob HEAD:public/video/video-hero.webm > build/client/video/video-hero.webm`).

#### Origen de los medios de Eventos (`pnpm video`)

`public/video/eventos-hero.{webm,mp4}` y `eventos-poster.jpg` son derivados de un original que **no se versiona** (ni en
LFS): muestra personas identificables, posibles menores, y tiene audio. La organización entregó el material y autorizó
su uso. Hoy está en el equipo de desarrollo:

```
C:\Users\jhons\OneDrive\Documents\Freelance\Seguimiento\Imágenes\videos\eventos-hero-original.mp4
```

(36 s, 1024×576, H.264 + AAC; SHA-256 `90a242c0775b2f3f…`). Para regenerarlos (`scripts/video.mjs`):

```
pnpm video "C:\Users\jhons\OneDrive\Documents\Freelance\Seguimiento\Imágenes\videos\eventos-hero-original.mp4"
# o con la variable de entorno EVENTOS_VIDEO_ORIGINAL y `pnpm video`
```

Toma de 16,0 a 24,0 s (bucle de 8 s con corte seco: un fundido superponía dos encuadres, porque la cámara se desplaza),
sin audio ni metadatos, sin ajuste de color y sin ampliar los 1024×576.
VP9 CRF 40 y H.264 CRF 29; el póster es el primer fotograma del bucle. El script falla si algún archivo tiene audio o si
los tres pesan 3 000 000 bytes o más. Necesita ffmpeg (PATH, `FFMPEG_DIR` o la instalación de Shutter Encoder). No
forma parte del build; si cambian los medios, cámbiales el nombre (`/video/*` se cachea 30 días).

## Variables de entorno

Se leen en un solo lugar, `src/env.ts` (tipadas en `src/vite-env.d.ts`); ver `.env.example`.

| Variable              | Para qué                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------ |
| `VITE_SITE_INDEXABLE` | **Interruptor único** de indexación: `<meta name="robots">` (React) y `robots.txt` (build) |
| `VITE_SITE_URL`       | Origen público (sin barra final) para `canonical`, `hreflang` y `og:url` absolutos         |
| `VITE_FORMS_ENABLED`  | Interruptor de los formularios (Netlify Forms); `false` en producción, `true` en previews  |
| `PORT`                | Puerto de `pnpm dev` (8443) y de `pnpm preview` (4173)                                     |

## Indexación

Hoy el sitio **no es indexable**: `robots.txt` con `Disallow: /` y `<meta name="robots" content="noindex,
nofollow">`, ambos gobernados por `VITE_SITE_INDEXABLE` ([ADR 0007](./adr/0007-indexacion.md)). Además,
`netlify.toml` añade `X-Robots-Tag: noindex` a las previsualizaciones. Se revisa en la Fase 6.

## Build, salida y hosting

- `pnpm build` ejecuta `react-router build` y escribe en **`build/client`** (se publica) y `build/server` (no se
  publica). Cada ruta es `ruta/index.html`; también se genera `__spa-fallback.html`, que **no se usa**.
- `netlify.toml`: `publish = "build/client"`; cabeceras de caché largas para `/assets`, `/video`, `/slider` y
  `/branding`; `X-Robots-Tag` en previsualizaciones.
- **Node:** la versión vive en un único archivo, `.node-version` (≥ 22.22, requisito de React Router 8), que leen
  Netlify, mise y GitHub Actions (`node-version-file`); `engines` en `package.json` lo refuerza.
- `pnpm preview` sirve `build/client` imitando a Netlify (carpeta sin barra → 301; ruta inexistente → 404, sin
  fallback SPA).

### La página 404

**Estado 404 real, sin JavaScript.** Netlify sirve `404.html` con estado 404 para toda ruta que no existe, sin reglas.
**El prerender de React Router falla si una ruta responde distinto de 200** («Received a 404 status code…»), así que la
404 no puede prerenderizarse devolviendo 404. Cómo se resuelve:

1. Una ruta comodín `*` (`app/routes/not-found.tsx`) muestra `NotFoundPage` en cualquier URL desconocida (el cliente
   la hidrata con la URL real, p. ej. `/foo/`).
2. Se prerenderiza en `/404/` y `/en/404/` (`NOT_FOUND`, que responden 200 durante el build).
3. `scripts/finalize-build.mjs` (encadenado en `pnpm build`) mueve esos HTML a `build/client/404.html` y
   `build/client/en/404.html` y borra las carpetas `404/`: `/404/` tampoco debe responder 200.
4. `netlify.toml` añade `/en/* → /en/404.html` con estado 404 (según la documentación de Netlify, un archivo existente
   tiene prioridad, así que no afecta a `/en/` ni a `/en/about/`). Verificado en Netlify con `curl -I` (2026-11-22); `pnpm preview` la imita.
5. La 404 lleva `noindex`, sin canonical ni hreflang. Su contenido enlaza a la portada y a la portada del otro
   idioma; las páginas principales no se listan ahí porque ya están en el pie, justo debajo.

**No** se añade la regla `/* → /__spa-fallback.html`: respondería 200 a URL inexistentes (soft-404).

### Figma Make deja de ser el entorno de ejecución

Las decisiones de renderizado ([ADR 0001](./adr/0001-renderizado.md)) y de separar Figma
([ADR 0006](./adr/0006-figma-make.md)) tienen dos consecuencias:

1. **Figma Make ya no ejecuta el proyecto.** Desarrollo, pruebas y despliegue son pnpm, GitHub Actions y Netlify.
   `.figma/` se conserva intacta, pero sus scripts (`.figma/make/deploy` usa `--build-dir dist`) ya no encajan
   con la salida `build/client`.
2. **La carpeta de salida cambió de `dist/` a `build/client`.** `netlify.toml` ya la refleja.

Los plugins exclusivos de Figma están en `config/vite-plugins/figma.ts` y se cargan solo si hay variables
`FIGMA_*` o `USE_FIGMA_PLUGINS=true`; no se han probado con React Router.

## Calidad automatizada

| Herramienta                       | Para qué                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------- |
| `react-router typegen` + `tsc`    | Tipos estrictos (`noUnused*`, `noUncheckedIndexedAccess`) y tipos de rutas   |
| ESLint (flat) + typescript-eslint | Calidad; límites de capas; `jsx-a11y`; globals de Node solo en configuración |
| oxfmt                             | Formato (`.oxfmtrc.json`: comillas simples, sin `;`, 120 cols)               |
| Vitest + Testing Library          | Humo por página e idioma, enlaces y anclas (`src/app/site.test.tsx`), intro  |
| `pnpm verify:build`               | HTML generado: lang, h1, title, canonical, hreflang de cada ruta y la 404    |
| `pnpm test:e2e`                   | Playwright: menú ES/EN, idioma, 404 con estado real, intro, pie (`e2e/`)     |
| husky + lint-staged               | Formato y ESLint sobre lo que se va a commitear                              |
| GitHub Actions                    | typecheck, lint, formato, pruebas, build, verify:build y e2e en cada PR      |
| Playwright                        | `e2e/` (suite corta) y `scripts/capture.mjs` / `measure-intro.mjs`           |

`.react-router/` (tipos generados) está en `.gitignore` y se incluye en `tsconfig` como indica la documentación.
