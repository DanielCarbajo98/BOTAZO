# GasolinaHoy (nombre provisional)

Comparador del precio de la gasolina y el diésel **hoy** en todas las gasolineras de España,
con datos oficiales del Ministerio para la Transición Ecológica (se actualizan cada ~30 min).
Preparado para monetizar con Google AdSense.

> Fase 1: carburantes. Fase 2 (pendiente): comparador de supermercados.

## Qué incluye

| Página | URL de ejemplo | Para qué |
|---|---|---|
| Portada | `/` | Top 20 más baratas de España, media por provincia, buscador |
| Por combustible | `/diesel`, `/gasolina-95`, `/gasolina-98`, `/diesel-premium`, `/glp` | Lo mismo para cada combustible |
| Provincia | `/gasolina-95/madrid` | Mapa, top 50, estadísticas y lista de municipios |
| Municipio | `/diesel/madrid/getafe` | Todas las gasolineras del municipio por precio |
| Cerca de mí | `/cerca` | Geolocalización del navegador, radio 3–50 km |
| API | `/api/cerca?lat=..&lon=..&radio=10&c=diesel` | JSON para la página "cerca de mí" |
| SEO | `/sitemap.xml`, `/robots.txt` | Miles de páginas indexables (provincia × municipio × combustible) |
| Ads | `/ads.txt` + huecos `<AdSlot/>` | Se activan al poner tu ID de AdSense |
| Legal | `/privacidad` + banner de cookies | Base para cumplir RGPD (revísalo antes de publicar) |

Cada página se genera la primera vez que alguien la visita y se cachea 30 minutos (ISR),
así que es rápida y barata de alojar. Los datos se descargan una sola vez cada 30 min por servidor.

## Arrancar en local

```bash
cd gasolina-web
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

Si la API del Ministerio no responde desde tu red, usa datos de ejemplo:

```bash
FUEL_USE_SAMPLE=1 npm run dev
```

## ⚠️ Importante: acceso a la API del Ministerio

El Ministerio ha movido la API. La web prueba, por este orden:

1. `FUEL_API_URL` (si la defines; p. ej. un proxy propio en España)
2. `https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/...` (dominio nuevo)
3. `https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/...` (antiguo, devuelve 503)

El dominio nuevo corta la conexión TLS desde servidores fuera de España, así que
comprueba desde tu ordenador:

```bash
curl -s -o NUL -w "%{http_code}\n" https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/
```

Resultado: **desde España da 200**; desde servidores de fuera, no. Por eso se usa un relay:

### Relay en España (`relay/`)

Un VPS pequeño **alojado en España** descarga los precios cada 15 min y los sirve por HTTPS.
La web (en Vercel) los lee de ahí con `FUEL_API_URL`.

1. Contrata un VPS Ubuntu con centro de datos en España (Madrid o Barcelona).
2. Antes de nada, comprueba en él que la API responde:
   `curl -s -o /dev/null -w "%{http_code}\n" https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/Listados/Provincias/`
3. Copia la carpeta `relay/` al VPS y ejecuta `sudo bash setup.sh`.
   Instala Caddy (HTTPS automático), el script de descarga y un cron cada 15 min.
4. Al terminar te muestra la línea para Vercel, del tipo
   `FUEL_API_URL=https://1-2-3-4.sslip.io/estaciones.json`.

El script solo sustituye el fichero si la descarga es válida (más de 5000 gasolineras), así que
si el Ministerio falla un rato la web sigue mostrando los últimos precios buenos.
Log: `/var/log/precios.log`.

## Publicar (Vercel, gratis para empezar)

1. Importa el repo en vercel.com y pon **Root Directory = `gasolina-web`**.
2. Variables de entorno: `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_SITE_URL` (tu dominio).
3. Compra el dominio y conéctalo en Vercel.
4. Da de alta el sitio en Google Search Console y envía `/sitemap.xml`.

## Activar AdSense

1. Solicita AdSense con el dominio ya publicado y con algo de contenido/tráfico.
2. Pon `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX` en Vercel. Con eso:
   - los huecos `AdSlot` pasan a ser anuncios adaptables reales,
   - `/ads.txt` se genera solo.
3. Para la UE Google exige una CMP certificada: lo más fácil es activar el mensaje de
   consentimiento de AdSense (Privacidad y mensajes → RGPD) y quitar `CookieBanner`.
4. Completa los datos del titular en `/privacidad`.

## Estructura

```
src/lib/stations.ts      descarga, normaliza y cachea los precios; consultas (ranking, cerca, medias)
src/lib/fuels.ts         combustibles soportados y formato de precio
src/lib/text.ts          nombres bonitos ("PALMAS (LAS)" → "Las Palmas") y slugs
src/lib/sample.ts        datos ficticios solo para desarrollo
src/components/          tabla, mapa (Leaflet + OpenStreetMap), anuncios, cookies...
src/app/                 páginas y rutas
```

## Próximos pasos

- Histórico de precios en Supabase (gráfica "últimos 30 días" por provincia) — muy bueno para SEO.
- Alertas por email/Telegram: "avísame cuando el diésel baje de X € en mi zona".
- Página por gasolinera (`/gasolinera/[id]`).
- Fase 2: supermercados (empezando por una cesta de ~200 productos básicos).
