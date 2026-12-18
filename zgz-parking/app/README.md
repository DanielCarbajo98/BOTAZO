# Cierzo (app)

App de zona azul y naranja de Zaragoza. Expo SDK 58, React Native, TypeScript y Expo Router.

## Arrancar

```bash
npm install
npx expo start
```

Escanea el QR con la app **Expo Go** en el móvil (iOS o Android). Para las notificaciones con botón "+15 min" y el mapa con Google Maps en Android hace falta una development build: `npx eas-cli@latest build --profile development`.

## Comprobar

```bash
npm test          # reglas de tarifas, horario, festivos y denuncias
npm run typecheck
```

## Estructura

- `src/lib/tariff.ts`: reglas oficiales de Z+M (tarifas, máximos, horario 9–14 y 17–20, festivos de Zaragoza con Semana Santa, anulación de denuncias). Preparado para el pago por minuto de 2027 cambiando la tarifa a `perMinute`.
- `src/data/zones.ts`: polígonos de zonas y detección por GPS. **Datos de ejemplo**: hay que sustituirlos por los oficiales.
- `src/data/garages.ts`: parkings. **Datos de ejemplo.**
- `src/lib/payments.ts`: interfaz de pagos con un proveedor simulado (no cobra). Aquí van Stripe y Bizum.
- `src/lib/notifications.ts`: aviso 10 minutos de pago antes del final, con acción "+15 min".
- `src/store/useStore.ts`: estado persistente (matrículas, tique activo, historial).
- `src/app/`: pantallas (Aparcar, Multas, Parkings, Cuenta).

## Pendiente para producción

1. Polígonos oficiales de zonas y sectores.
2. Backend (cuentas, validación de importes, facturas) y pasarela real (Stripe + Bizum/Redsys).
3. Homologación con el Ayuntamiento para que los controladores vean los tiques por matrícula.
4. Clave de Google Maps para Android (`android.config.googleMaps.apiKey` en `app.json`).
5. Iconos y pantalla de inicio con la marca.
