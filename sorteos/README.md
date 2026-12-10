# Sorteazo — Sorteos de Instagram por 1€

Web de una sola página: pegas el enlace de la publicación, eliges las condiciones,
pagas 1€ y sale el ganador al azar con un certificado que puedes compartir.

## Cómo funciona

1. **Enlace** de la publicación (post, reel o vídeo).
2. **Condiciones**: nº de ganadores, menciones mínimas (@amigos), una participación
   por persona, y en "Más opciones": suplentes, palabra/#hashtag obligatorio,
   usuarios excluidos y nombre del sorteo.
3. **Comentarios**:
   - *Pegar a mano* (siempre disponible): uno por línea `@usuario texto`, o CSV/JSON.
     Un contador en vivo muestra cuántas participaciones son válidas antes de pagar.
   - *Automático* (si configuras `APIFY_TOKEN`): se descargan solos tras el pago.
4. **Pago de 1€** con Stripe Checkout → página `/sorteo/<código>` con animación,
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
| `MAX_COMMENTS` | Máximo de comentarios por sorteo automático (500 por defecto) |
| `DB_PATH` | Ruta del SQLite; ponla en un volumen persistente |

## Activar la descarga automática (Apify)

1. Crea una cuenta en apify.com y añade un método de pago.
2. En *Settings › API & Integrations* copia tu **Personal API token**.
3. Ponlo como variable `APIFY_TOKEN` en tu hosting (nunca en el código).
4. Reinicia: aparecerá la pestaña "⚡ Automático" y será la opción por defecto.

Se usa el actor `apify/instagram-comment-scraper` (~1,90 $ por 1.000 comentarios).
Con `MAX_COMMENTS=500` el coste máximo es ~0,95 $ por sorteo; ajústalo a tu margen.
Si una publicación tiene más comentarios que el límite, el certificado lo indica
("sobre los primeros N comentarios") y para esos casos conviene pegar a mano.

## Límites a tener en cuenta

- Instagram no permite comprobar desde fuera si alguien **sigue la cuenta o dio like**;
  por eso hay suplentes y la web lo explica en las FAQ.
- La descarga automática usa un servicio de terceros (Apify) que lee la publicación
  pública; cuesta unos céntimos por sorteo y depende de que Instagram no la bloquee.
- Si un sorteo automático falla tras pagar, la página muestra el código para devolver el euro
  (la devolución es manual desde Stripe).
