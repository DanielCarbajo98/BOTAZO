# Sorteazo — Sorteos de Instagram desde 1,49€

Web de una sola página: pegas el enlace de la publicación, eliges las condiciones,
pagas y sale el ganador al azar con un certificado que puedes compartir.

## Cómo funciona

1. **Enlace** de la publicación (post, reel o vídeo).
2. **Condiciones**: nº de ganadores, menciones mínimas (@amigos), una participación
   por persona, y en "Más opciones": suplentes, palabra/#hashtag obligatorio,
   usuarios excluidos y nombre del sorteo.
3. **Comentarios**:
   - *Pegar a mano* (siempre disponible): uno por línea `@usuario texto`, o CSV/JSON.
     Un contador en vivo muestra cuántas participaciones son válidas antes de pagar.
   - *Automático* (si configuras `APIFY_TOKEN`): se descargan solos tras el pago.
4. **Pago** con Stripe Checkout (precio según la tabla de abajo) → página `/sorteo/<código>` con animación,
   ganadores, suplentes y certificado.

**Sorteo verificable**: el ganador se elige con HMAC-SHA256 a partir de una semilla
aleatoria. El certificado publica la semilla y el hash SHA-256 de la lista de
participantes (descargable), así cualquiera puede reproducir el resultado.

## Arrancar en local

```bash
cd sorteos
npm install
npm run dev
```

Abre http://localhost:3000. Sin `STRIPE_SECRET_KEY` el pago es **de prueba** (no cobra).

```bash
npm test
```

## Producción (Railway, Render…)

Requiere Node ≥ 22.13. Crea un servicio con directorio raíz `sorteos/`,
comando `npm start` y estas variables (ver `.env.example`):

| Variable | Para qué |
|---|---|
| `BASE_URL` | URL pública, p. ej. `https://sorteazo.com` |
| `NODE_ENV=production` | Desactiva el pago de prueba |
| `STRIPE_SECRET_KEY` | Clave secreta de Stripe |
| `STRIPE_WEBHOOK_SECRET` | Webhook `checkout.session.completed` → `https://TU-DOMINIO/api/stripe/webhook` |
| `APIFY_TOKEN` | Descarga automática de comentarios (ver abajo) |
| `PRICE_POINTS`, `MIN_PROFIT_EUR`, … | Precios y márgenes (ver abajo) |
| `DB_PATH` | Ruta del SQLite; ponla en un volumen persistente |

## Activar la descarga automática (Apify)

1. Crea una cuenta en apify.com y añade un método de pago.
2. En *Settings › API & Integrations* copia tu **Personal API token**.
3. Ponlo como variable `APIFY_TOKEN` en tu hosting (nunca en el código).
4. Reinicia: aparecerá la pestaña "⚡ Automático" y será la opción por defecto.

Al pegar el enlace, la web cuenta los comentarios (actor `apify/instagram-scraper`,
~0,003 $ por consulta, máx. 15 consultas/hora por IP) y muestra el precio. Después del
pago, los descarga con `apify/instagram-comment-scraper`.

## Precios: siempre ≥ 1€ de beneficio por sorteo

Los tramos se calculan en `src/pricing.js` con los costes del **peor caso**:
Stripe con tarjeta no europea (3,25% + 0,25€), Apify en plan gratuito (2,60 $ / 1.000
comentarios) y 1 $ = 1 €. El beneficio mínimo es el mayor entre 1€ y el 25% del precio.

| Modo | Comentarios | Precio | Beneficio mínimo |
|---|---|---|---|
| Pegar a mano | sin límite | 1,49€ | 1,19€ |
| Automático | hasta 70 | 1,49€ | 1,01€ |
| Automático | hasta 440 | 2,49€ | 1,01€ |
| Automático | hasta 1.000 | 3,99€ | 1,01€ |
| Automático | hasta 1.500 | 5,99€ | 1,64€ |
| Automático | hasta 2.600 | 9,99€ | 2,65€ |
| Automático | hasta 4.000 | 14,99€ | 3,85€ |
| Automático | hasta 6.700 | 24,99€ | 6,50€ |
| Automático | hasta 13.600 | 49,99€ | 12,75€ |

Con tarjetas europeas y planes de Apify más baratos, el beneficio real es mayor.
Garantías en el código:
- El **precio lo decide el servidor** según el recuento real; el navegador no puede cambiarlo.
- Cada descarga lleva `maxItems` y `maxTotalChargeUsd`: Apify **no puede gastar más** del tope del tramo.
- El pago solo se da por bueno si el importe cobrado por Stripe es el del tramo.
- Se elige el tramo con un 15% de margen por si llegan comentarios entre la consulta y el pago.
- `npm test` comprueba que ningún tramo deja menos de 1€.

Para cambiar precios o márgenes usa las variables `PRICE_POINTS`, `MIN_PROFIT_EUR`,
`MIN_MARGIN`, `STRIPE_FEE_PCT`, `STRIPE_FEE_FIXED` y `APIFY_COST_PER_COMMENT`.

## Límites a tener en cuenta

- Instagram no permite comprobar desde fuera si alguien **sigue la cuenta o dio like**;
  por eso hay suplentes y la web lo explica en las FAQ.
- La descarga automática usa un servicio de terceros (Apify) que lee la publicación
  pública y depende de que Instagram no la bloquee.
- Las consultas de precio que no acaban en compra cuestan ~0,003 $ cada una (limitadas por IP).
- Si un sorteo automático falla tras pagar, la página muestra el código para devolver el dinero
  (la devolución es manual desde Stripe).
