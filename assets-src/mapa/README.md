# Fuentes del mapa del Putumayo

`pnpm mapa` (scripts/mapa.mjs) genera con estos archivos `src/features/proyectos/mapa-geo.ts`. Descargadas el
**2026-11-29**.

## `municipios-putumayo-dane-mgn2025.geojson`

- **Fuente:** DANE, Marco Geoestadístico Nacional 2025, capa 317 «Municipio», departamento 86:
  `https://geoportal.dane.gov.co/mparcgis/rest/services/MGN2025/Serv_CapasMGN_2025/FeatureServer/317/query`
  (`where=dpto_ccdgo='86'`, `outFields=mpio_cdpmp,mpio_cnmbre`, `outSR=4326`, `geometryPrecision=5`, `f=geojson`).
  El MapServer del mismo servicio devuelve las geometrías vacías.
- **Licencia:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  ([condiciones del Geoportal](https://geoportal.dane.gov.co/acerca-del-geoportal/licencia-y-condiciones-de-uso/)). Cita
  que pide el DANE: «Departamento Administrativo Nacional de Estadística - DANE: www.dane.gov.co». El sitio la muestra
  bajo la leyenda e indica que los límites están simplificados.

## `rio-putumayo-osm.geojson`

- **Fuente:** OpenStreetMap, por Overpass API: `way["waterway"="river"]["name"~"Putumayo",i](-1.2,-77.3,1.5,-73.7);`.
  Cada tramo conserva su identificador (`osmWay`).
- **Licencia:** [ODbL](https://www.openstreetmap.org/copyright). Crédito en el sitio: «© colaboradores de OpenStreetMap».

## `colombia-natural-earth-50m.geojson`

- **Fuente:** [Natural Earth](https://www.naturalearthdata.com/) `ne_50m_admin_0_countries`, solo Colombia.
- **Licencia:** dominio público; no requiere crédito.
