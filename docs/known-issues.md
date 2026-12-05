# Problemas conocidos

Registro de lo detectado y **no corregido a propósito** (las Fases 1, 2A y 2B no rediseñan ni inventan contenido).
Cada punto indica la fase en la que conviene resolverlo (según el plan de 6 fases).

## Bloqueantes antes de publicar formularios o donaciones

- **El formulario de Salud NO puede activarse en producción** (`VITE_FORMS_ENABLED`, hoy `"false"` en `netlify.toml`) hasta que
  `/privacidad/` tenga la política real (Ley 1581 de 2012; los datos se guardan en Netlify, en EE. UU.: transferencia
  internacional). Hoy `/privacidad/` (`/en/privacy/`) es una página provisional `noindex` que solo evita que el enlace del
  consentimiento esté roto. Al activarlo: política real, quitar `privacidad` de `NOINDEX_ROUTES`, encender
  `PRIVACIDAD_EN_PIE` (el enlace del pie, hoy oculto) y poner `"true"` en producción (ver ADR 0009).
- **Política de tratamiento de datos personales (Ley 1581 de 2012).** Antes de publicar **cualquier formulario**
  (contacto) **o canal de donación** debe existir la política de tratamiento de datos, **redactada por la organización
  con asesoría legal**, publicada en `/privacidad/` (ruta nueva en la tabla de rutas, con su enlace en el pie). No se
  redacta aquí: es un texto jurídico de la organización. Mientras no exista, «Aviso legal» y «Política de privacidad» no
  se muestran en el pie (ver abajo). _Requisito bloqueante._

## Para la fase de rediseño de Inicio (Nosotros ya rediseñada en la Fase 3)

- **Adelanto de Misión y Visión en Inicio.** Se decidió **no** mostrarlo en la 2B (ni siquiera como enlaces sueltos).
  Retomarlo en el rediseño de Inicio; si se hace, leer las mismas claves de `content/nosotros` (sin copiar) y enlazar a
  `/nosotros/#mision`.
- **Retratos de la junta directiva: resolución justa en María.** Su recorte a medio cuerpo mide 444×555 y no se amplía; en
  escritorio la tarjeta mide 341 px, así que en pantallas de alta densidad se ve algo más suave que las otras. Para
  mejorarla hace falta una foto más cercana o de más resolución. El Taita aparece aparte, en «Liderazgo ancestral».
- **Descripciones muy cortas.** Las de Nosotros y Contacto (`common.nav[*].desc`, ~40 caracteres) son honestas pero
  débiles para buscadores. Mejorarlas con el contenido definitivo.
- **Páginas con contenido por llegar.** `/colaborar/` reutiliza el texto de «Colaborar» más el aviso «Esta sección estará disponible
  pronto» (`/proyectos/`, `/salud-y-medicina-tradicional/`, `/eventos/` y `/galeria/` ya tienen su diseño); `/contacto/` solo
  tiene título, descripción y el aviso (`ProvisionalPage`).
- **Pie sin contacto, redes ni enlaces legales, a propósito.** Faltan el correo, el WhatsApp y las URL de las redes: al
  completar `content/contacto.ts` aparecen sus bloques. «Política de privacidad» está oculta (`PRIVACIDAD_EN_PIE`, ver el
  bloqueante de arriba); «Aviso legal» no existe todavía.
- **Uniones del pie.** Sobre las secciones claras (Colaborar, Contacto, Privacidad y Gracias) el paso al cielo
  del paisaje es suave (1,3–1,4:1) y el patrón lateral se corta en el borde; se aprobó sin excepciones por página. La de
  Inicio hay que volver a mirarla cuando «Colaborar» tenga su fotografía.
- **Salud a 320 px desborda 12 px (en español).** En el título «Seguridad, ética y acompañamiento», la palabra
  «acompañamiento» no cabe a ese tamaño y la página se desplaza en horizontal. Es anterior al pie nuevo (se detectó con
  sus e2e, que por eso miden el desborde del pie y no el de la página). _Corregir en una tarea de Salud._
- **Duración del intro.** Ver la sección «Accesibilidad y comportamiento» (mediciones de la 2B).

## Despliegue y SEO (por verificar en el primer despliegue)

- **Sitio no indexable a propósito.** `robots.txt` con `Disallow: /` y `<meta name="robots" content="noindex,
  nofollow">`, gobernados por `VITE_SITE_INDEXABLE` (ver [ADR 0007](./adr/0007-indexacion.md)). _Se cambia en la
  Fase 6._
- **`VITE_SITE_URL` sin definir.** Hasta que se defina, `canonical`, `hreflang` y `og:url` salen como rutas
  relativas a la raíz. Google recomienda URL absolutas en `hreflang`. Definirla en Netlify antes de publicar.
- **Netlify verificado (2026-11-22, `curl -I` contra producción y la previsualización del PR #5).** Funciona:
  `/no-existe/` → 404 en español y `/en/no-existe/` → 404 con la página en inglés (`<html lang="en">`; la regla
  `/en/* → /en/404.html` de `netlify.toml` es correcta y no tapa `/en/` ni `/en/about/`); `/en` → 301 a `/en/` (no
  hace falta regla propia); `/nosotros/` y `/en/about/` → 200; `Cache-Control` de `/slider/slider1.webp` =
  `max-age=2592000` (30 días) y de `/assets/*` = `max-age=31536000, immutable`; `X-Robots-Tag: noindex` solo en la
  previsualización (no sale en producción); `robots.txt` con `Disallow: /` en ambas; `<meta name="robots">` con
  noindex en producción; Git LFS en Netlify (los `.webp` se sirven como imagen). Sigue en pie, a propósito, que el
  sitio no es indexable (ver arriba).
- **`/404` y `/en/404` (sin barra) responden 200 en Netlify** (es `404.html`, que Netlify sirve con «URL limpias»), y
  `/404/` → 301 a `/404`. No es una página enlazada ni indexable (lleva `noindex`), y el 404 real sí se da en cualquier URL
  inexistente; se deja anotado por si en la Fase 6 se quiere forzar 404 también ahí.
- **`VITE_SITE_URL` sigue sin definir en Netlify** (comprobado: `canonical`, `hreflang` y `og:url` salen relativos; ver
  arriba).
- **Node en Netlify.** `.node-version` fija 22.22.0; los despliegues construyen, pero no se ha confirmado que Netlify use
  exactamente esa versión (no verificable con `curl`; mirar el registro del despliegue).
- **Sin Open Graph completo.** Falta `og:image` (y `twitter:*`). `og:title`, `og:description`, `og:locale`, `og:url` y
  `og:type` sí están. _Fase 2B/6._
- **Títulos y descripciones.** Salen solo de textos existentes (aprobados en la 2B): la portada ya no usa el nombre
  del diseño de trabajo. Revisar con el contenido definitivo.

## Contenido

- **Salud: pendientes.** (1) El texto del «Protocolo de preparación y salud» es una propuesta basada solo en los cuatro
  puntos de los stakeholders: la organización debe validarlo antes del merge. (2) La foto del hero mide 1280×960 (enderezada,
  1260×936) y no se amplía: en pantallas de 1920 px se estira 1,5× y se ve algo blanda bajo los velos. (3) Netlify: activar en el panel la detección de formularios y la notificación
  por correo; comprobar en una previsualización que el envío queda guardado y llega la notificación (no se ha verificado).
  (4) La entrada escalonada del hero de Inicio y el resto de Salud no tienen aún revisión de accesibilidad con lector de
  pantalla real (solo axe y pruebas automáticas).
- **Marco legal retirado.** La página «Transparencia y Gobernanza» (marco legal, estatutos y documentos) y el cierre «Marco
  legal y estatutos» de Nosotros se retiraron por decisión de los stakeholders. No hay redirección (el sitio aún no está
  indexado). Su texto queda en el historial de git (commits anteriores al PR de este lote).

- **Margen izquierdo de las secciones (fase 4).** `PageHero` (hero de Nosotros, Salud y Proyectos) y el `Llamado` de Proyectos
  ponen el `px-6` DENTRO de `max-w-6xl`, de modo que a 1440 px su texto empieza en x=168; el resto de las secciones (incluidos
  `Solicitar` de Salud y los bloques de Proyectos) lo ponen FUERA y empieza en x=144. Unificar en la fase 4 (elegir uno y
  aplicarlo a `PageHero` y `Llamado`).
- **Textos provisionales.** Ya no queda ningún texto entre corchetes en `src/content` (una prueba,
  `src/content/content.test.ts`, falla si aparece alguno). `MediaPlaceholder` sustituye fotografías en varias
  secciones. _Fase 3/5._

- **Proyectos: pendientes.** (1) **Confirmar con los stakeholders** la cuarta referencia del «Marco de protección»: «Decenio
  Internacional de las Lenguas Indígenas 2022–2032 (UNESCO)» / «International Decade of Indigenous Languages 2022–2032 (UNESCO)»
  (sustituyó a «Directrices de la UNESCO», cuyo documento no estaba identificado). (2) **La línea de estado del hero está oculta**
  (`hero.estado.visible: false` en `content/{es,en}/proyectos.ts`) hasta que se confirmen los estados («en construcción», «en
  desarrollo», «en diseño»); basta cambiar ese valor para mostrarla. (3) **Faltan 5 fotos** (`assets-src/proyectos/`: hero, 3 tarjetas
  y fondo del llamado): se ven marcadores sin texto; al llegar hay que escribir el texto alternativo de las tarjetas
  (hoy `''`). La de «¿Por qué es importante…?» ya está (ver «Fotos verticales con logos» en ARCHITECTURE). (4) «Ten-Year Plan for Native Languages 2022–2032» es una traducción propia de «Plan Decenal de Lenguas
  Nativas»: no la hemos visto en una fuente oficial en inglés. (5) «At critical risk of disappearing» describe el estado de la lengua
  sin usar una categoría oficial (p. ej. del Atlas de la UNESCO), que no hemos verificado. (6) El hero de Salud en móvil crece
  25–58 px respecto a antes por el cambio de `PageHero` a altura mínima (corrige el eyebrow bajo el encabezado fijo); quedan unas
  pocas diferencias de render (< 0,02 % de los píxeles) en esa página, aceptadas. (7) Sin revisión con lector de pantalla real
  (solo axe y pruebas automáticas).

## Galería: pendientes

- **Foto «hombre de noche», fuera por autoría sin confirmar.** El archivo entregado (`25a hombre_de_noche.webp`) es un
  recorte de una imagen que lleva el logo de un tercero, «El mundo mágico», que el recorte deja fuera. No se publica
  material de terceros sin crédito ni confirmación. Para publicarla: confirmar la autoría y el permiso (y el crédito, si
  lo hay), y añadirla en `content/galeria.ts`, sus textos y `GALERIA_ORIGINALES` (`scripts/images.mjs`).
- **Textos pendientes de la organización:** la bajada de la cabecera y la frase del llamado (ocultas mientras estén
  vacías). De las fotos, solo dos tienen pie y ninguna lugar, año ni evento: por eso no se ve el selector «Año o evento»
  y en móvil casi ninguna lleva texto bajo la miniatura.
- **Originales sin copia en el repositorio.** Los de la Galería solo están en el equipo de desarrollo
  (`Imágenes\galeria-originales\`): sin esa carpeta no se pueden regenerar los derivados. La organización debe guardar
  una copia.
- **Visor y «Atrás» en un teléfono real.** Las e2e prueban el historial, pero Playwright no simula el gesto del sistema
  de Android (que puede cerrar el diálogo sin navegar) ni el deslizamiento desde el borde de iOS. Probar en ambos.
- **Cambios de foto muy seguidos.** El visor calcula la foto siguiente con la que está pintada: dos pulsaciones antes de
  que React repinte avanzan una sola.
- **Eventos todavía no enlaza a la Galería filtrada** (`enlaceGaleria` está lista).
- **Git LFS: `GIT_LFS_FETCH_INCLUDE` en `netlify.toml` no limita la descarga** (probado y revertido en el PR #16). En la
  previsualización el build recibió `GIT_LFS_FETCH_INCLUDE="public/**"`, los 75 archivos de `public/` llegaron idénticos,
  pero los 8 de `assets-src/` **también llegaron reales**. Lo coherente es que Netlify necesite la variable antes de
  clonar, cuando aún no ha leído `netlify.toml` (así lo dice un
  [hilo de su foro](https://answers.netlify.com/t/defining-environment-variables-for-git-lfs-in-netlify-toml/34772), de
  2021); no se descartó que influya su caché. Para reintentarlo: definirla en el panel de Netlify, desplegar sin caché y
  comprobar que `assets-src/` queda como punteros (el diagnóstico está en el commit revertido,
  `scripts/lfs-diagnostico.mjs`). Que las imágenes lleguen bien no prueba que el filtro se aplicara.

## Proyectos: fichas de «Nuestro compromiso»

- **Los enlaces externos no se prueban en CI** y pueden cambiar. NORMLEX (Convenio 169, en) y UNESDOC (Decenio) piden una
  verificación contra bots: solo se pueden revisar a mano en un navegador. La organización o quien mantenga el sitio
  debería abrirlos de vez en cuando.
- **UNESDOC no ofrece el documento en español**, así que en español el botón del PDF enlaza la **versión resumida** del
  Plan de Acción publicada por FILAC (no por UNESCO); la fuente oficial sigue siendo UNESDOC, en inglés.
- **PDF del Plan Decenal:** es la edición 52.122 completa del _Diario Oficial_ (unos 5 MB); la Resolución DM 0063 empieza
  en la primera página, junto a otras normas.
- **Fuente del Plan Decenal:** está en `mng.mincultura.gov.co`; la misma ruta en `www.mincultura.gov.co` daba 404
  (noviembre de 2026).
- **PDF de Función Pública** (Ley 1381 y Ley 21): el servidor antepone un tabulador y un salto de línea al archivo.
  Algunos lectores estrictos avisan.
- **Sin probar en un teléfono real ni en Safari:** el gesto «Atrás» sobre la hoja, y el reproductor nativo (cambia de
  aspecto según el navegador).

## Eventos: pendientes

- **Contacto no ofrece todavía un canal para escribir.** «Más información» (de un evento sin enlace propio), «Escríbenos»
  (agenda vacía y llamado) llevan a `/contacto/`, que dice «disponible pronto». También «Ver la Galería» y «Colaborar»
  llevan a páginas provisionales. _Contacto es la siguiente fase: resolverlo antes de publicar eventos._
- **Textos de la organización** (ocultos hasta tenerlos, en `content/{es,en}/eventos.ts`): título y párrafos de la
  introducción, cita y autoría y frase del llamado. Se recomienda **no publicar sin la introducción**.
- **Eventos y fotos:** las listas de `content/agenda.ts` están vacías. Cada foto necesita año, derivados (`pnpm images`),
  pie y texto alternativo en los dos idiomas.
- **SEO:** se mantienen el título y la descripción actuales hasta que exista memoria. Propuesta pendiente: «Eventos y
  encuentros — ÉCOYAI» / «Agenda y memoria de los encuentros y celebraciones de ÉCOYAI.» (en: «Events and gatherings —
  ÉCOYAI» / «Upcoming and past gatherings and celebrations of ÉCOYAI.»). Sin `og:image` ni datos estructurados.
- **Sin probar** en Safari ni en iPhone (incluido el modo de bajo consumo), ni con un lector de pantalla real.
- **Reconstrucción diaria en Netlify (mejora pendiente).** El HTML estático se filtra con la fecha del último build: sin
  JavaScript, o antes de hidratar, un evento ya terminado sigue apareciendo hasta el siguiente despliegue (al hidratar
  se quita, y la página se desplaza un poco). Solución: un _build hook_ de Netlify disparado cada día después de
  medianoche en Colombia (p. ej. con una GitHub Action programada). La URL del hook es un secreto.

## Estilos y diseño

- **Texto justificado (ajuste general de los stakeholders).** Solo en párrafos de texto corrido, desde `md` (en móvil,
  a la izquierda), con la clase `justificado` (ver ARCHITECTURE). Las tarjetas estrechas (Valores, junta, texto del Taita)
  y los textos centrados quedan sin justificar a propósito. Pendiente de confirmar con los stakeholders: si lo quieren
  también en móvil y si desean extenderlo a las tarjetas estrechas (con guionado hay menos huecos, pero aparecen).

- **Colisión del token «selva» (resuelta en la Fase 3, queda un alias confuso).** El `--selva` (#0f1b16) del hero y el
  intro se renombró a `--color-noche`. Pendiente para la fase de paletas: el alias `--color-selva` (clase `bg-selva`…)
  apunta al azul huito (#1c2233) y su nombre confunde; se resuelve al consolidar las paletas (Huito y achiote, y las
  variables del hero/intro, que siguen conviviendo). _Fase 4._
- **Tamaños de texto pequeños (parcial).** Ya existe una escala tipográfica en tokens (`--text-*` en `@theme`, mínimo
  12 px) y `Eyebrow`/`SubTitle` la usan; la página Nosotros solo usa la escala. Siguen con `text-[10px]`/`text-[11px]`
  fuera de la escala: menú, selector de idioma, intro y portada (`Hero`, `Sections`).
  _Fase 4._
- **Contraste del acento.** Un comentario en `index.css` ya anota que el ámbar no alcanza 3:1 sobre el fotograma
  más claro del hero. _Fase 4._

## Accesibilidad y comportamiento

- **El botón del menú necesita JavaScript.** El panel va con `inert` cerrado y se abre con JS; sin JS la navegación
  completa está en el pie (enlaces reales), que basta para recorrer todo el sitio.
- **Con movimiento reducido ya no hay intro** (antes mostraba una versión corta). Es un cambio de comportamiento
  pedido en la Fase 2A.
- **Duración del intro (`node scripts/measure-intro.mjs [--profile <texto>]`).** El tope de 4 s del velo se cuenta desde el
  primer pintado y lo garantiza el script de `<head>`, sin depender de React (decisión tras la 2B; antes contaba desde
  hidratar y en Slow 4G llegaba a ~9,2 s). Medido: local ~3,2–4,0 s, 4G (9 Mbps, 170 ms) ~3,7 s, Slow 4G (1,6 Mbps,
  150 ms) ~4,0 s; disolución 0,5 s y entrada del hero 1,5 s. Con ahorro de datos (`saveData`) o `effectiveType`
  `slow-2g`/`2g`/`3g` no hay intro. Lo comprueban tests unitarios y e2e (Slow 4G, JavaScript retenido, conexión lenta).
  Pendiente: ver el intro a ojo en un navegador real.
- **Intro que depende del CSS.** El overlay existe siempre en el HTML y se muestra por `[data-intro='active']`;
  el script de `<head>` y `IntroProvider` deben seguir tomando la misma decisión (ambos usan la misma clave
  `ecoyai-intro-seen`, `prefers-reduced-motion` y la lista de rutas de la portada). Cualquier cambio en una condición debe
  hacerse en los dos; un test (`src/shared/intro/intro.test.tsx`) comprueba que coinciden.
- **El intro es solo de la portada y solo si la sesión empieza en ella:** entrar por `/nosotros/` (o una 404) lo da por
  visto. La navegación de idioma tampoco lo repite (el proveedor vive en la raíz); es lo deseado.
- **Los enlaces de salto y de ancla dentro de una página** (`#origen`, `#contenido`) son `<a>` normales; el resto de los
  internos son `<Link>` (navegación en cliente).
- **Texto vertical del hero de Inicio fuera de la pantalla.** «Territorio · Identidad · Saberes · Lengua · Tecnología»
  (desde `xl`) queda entero a la derecha de la ventana (a 1440 px empieza en x ≈ 1659) y el `overflow-hidden` del hero lo
  recorta: nadie lo ve. Detectado al revisar los héroes para el panel de accesibilidad; no se tocó para no cambiar el
  sitio en «Normal». La comprobación de héroes del e2e ignora lo que está entero fuera de la ventana. Decidir si se
  recoloca o se quita.
- **Encabezado a 320 px: el logotipo y el selector de idioma se solapan 4 px** (en «Normal»; con las opciones de texto
  del panel ya no, ver «Panel de accesibilidad» en ARCHITECTURE). Por eso la comprobación de héroes no revisa el
  encabezado en «Normal».

## Accesibilidad detectada por axe (no corregida en la Fase 3)

La e2e «accesibilidad (axe, WCAG A/AA)» (`e2e/site.e2e.test.ts`) recorre todas las páginas en es y en (1280 y 390 px, intro
visto, movimiento reducido) y falla ante cualquier infracción que no esté en su lista `KNOWN`. La página **Nosotros no tiene
ninguna propia**; lo que sigue ya existía y está fuera del alcance de la Fase 3 (al corregir una, quítala de `KNOWN`):

- **Selector de idioma (encabezado, todas las páginas)** — `label-content-name-mismatch` (WCAG 2.5.3, A): el `aria-label`
  («Cambiar idioma a inglés») no contiene el texto visible («ES»/«EN»). _Fase 4/5._
- **Portada** — `color-contrast`: las descripciones de
  «Explora» (`text-carbon/60`, 14 px; 4,0:1). Además `list` y `listitem`: la lista de «Explora» tiene un `<div>` (el `Reveal`)
  entre `<ul>` y cada `<li>`. _Fase 4 y rediseño de Inicio._
- axe no puede medir el contraste sobre fotografías (queda «incompleto»): el del texto del hero de Nosotros se midió aparte,
  píxel a píxel (peor caso 4,56:1).

## Calidad y herramientas

- **`react-hooks/set-state-in-effect` en `warn`** (3 avisos que `pnpm lint` muestra y no bloquean): la transición
  del carrusel (`Sections.tsx`, más un `exhaustive-deps` por la falta de `shown`) y `leave()` llamado desde un efecto
  en `shared/intro/intro-context.tsx`. Cambiarlos implicaría tocar la lógica del carrusel y del intro. Las
  decisiones «solo de cliente tras hidratar» de la 2A llevan un `eslint-disable` justificado. _Fase 2B/5._
- **ESLint fijado en 9.** `eslint-plugin-jsx-a11y` declara compatibilidad hasta ESLint 9; ESLint 9.39 aparece como
  «deprecated» en pnpm. Subir a ESLint 10 cuando el plugin lo soporte.
- **Cobertura de pruebas.** Humo por página e idioma, enlaces y anclas, HTML generado y una suite corta de extremo a
  extremo (menú, idioma, 404, intro al empezar en la portada, video de fondo y su botón; `pnpm test:e2e`). Siguen sin
  pruebas automáticas la cronología completa del intro y el carrusel (se verifican a mano).
- **Portada en móviles bajos (390×600).** El h1 queda en parte bajo el encabezado fijo: el hero tiene altura de pantalla
  (mínimo 600 px) y el contenido se alinea abajo. Es anterior al botón de pausa del video. _Rediseño de Inicio._
- **`console.error` en el `ErrorBoundary`.** No hay servicio de registro de errores.
- **Figma Make.** Los scripts de `.figma/make` (`deploy` usa `--build-dir dist`) ya no coinciden con la salida
  `build/client`, y los plugins de Figma no se han probado con React Router. La detección del entorno Figma
  (variables `FIGMA_*` o `USE_FIGMA_PLUGINS`) es una heurística no verificada.
- **`pnpm check` y pnpm fuera del PATH.** El script encadena llamadas a `pnpm`; en una máquina sin pnpm global
  (solo corepack) hay que ejecutar `corepack enable` o los pasos por separado.
- **`build/server` y `__spa-fallback.html`** se generan y no se publican/usan. Sin impacto.
