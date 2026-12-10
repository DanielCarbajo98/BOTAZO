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
| `APIFY_TOKEN` | Opcional: descarga automática de comentarios |
| `DB_PATH` | Ruta del SQLite; ponla en un volumen persistente |

## Límites a tener en cuenta

- Instagram no permite comprobar desde fuera si alguien **sigue la cuenta o dio like**;
  por eso hay suplentes y la web lo explica en las FAQ.
- La descarga automática usa un servicio de terceros (Apify) que lee la publicación
  pública; cuesta unos céntimos por sorteo y depende de que Instagram no la bloquee.
- Si un sorteo automático falla tras pagar, la página muestra el código para devolver el euro
  (la devolución es manual desde Stripe).
