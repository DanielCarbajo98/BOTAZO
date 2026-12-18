# Análisis: apps de aparcamiento y qué copiar de cada una

Objetivo: la app de estacionamiento regulado (zona azul ESRO y zona naranja ESRE) de Zaragoza más fácil del mercado. Nombre de trabajo: **Cierzo**.

## 1. Punto de partida en Zaragoza (datos oficiales Z+M, diciembre 2026)

| Concepto | Zona azul (ESRO) | Zona naranja (ESRE) |
| --- | --- | --- |
| Mínimo | 25 min · 0,25 € | 25 min · 0,25 € |
| Intermedio | 60 min · 0,70 € | 45 min · 0,75 € |
| Máximo | 120 min · 1,45 € | 60 min · 1,15 € |
| Residentes | 1 día · 1,30 € | 1 día 0,70 € · 5 días 2,50 € · 20 días 10 € |

- Horario regulado: lunes a viernes no festivos, 9:00–14:00 y 17:00–20:00. Sábados, domingos y festivos, gratis.
- Anulación de denuncia: 3,50 € (exceso de tiempo en los primeros 30 min, o residente con tique del día anterior), 8 € (exceso de más de 30 min, hasta 24 h del día en curso), 20 € (sin tique, hasta 24 h del día en curso).
- App oficial actual: **Zaragoza ApParca** (Z+M UTE), con alta por formulario y pago web aparte.
- Lo que viene: la ordenanza modificada en 2026 introduce **pago por minuto** y la ampliación de unas 6.800 a unas **21.745 plazas** con la nueva contrata, prevista para el segundo semestre de 2027 (Heraldo, 20-08-2026). La app tiene que estar preparada para eso desde el primer día.

Fuentes: zmute.com/usuarios/horarios-y-tarifas, zmute.com/usuarios/formas-de-pago, heraldo.es (20-08-2026).

## 2. Por qué falla la app actual (quejas típicas)

1. Alta larga con formulario antes de poder pagar nada.
2. Tienes que saber en qué zona/sector estás; la app no lo detecta bien.
3. Pagas tiempo cerrado: si vuelves antes, pierdes dinero.
4. No te avisa con margen antes de que caduque ni te deja ampliar fácilmente.
5. No explica que el tique "salta" la pausa de 14:00 a 17:00: la gente paga de más o tiene miedo de que la multen.
6. Anular una denuncia exige ir al parquímetro.
7. Diseño antiguo, muchos pasos, mensajes de error confusos.

## 3. Qué hace mejor cada app del mercado

| App | Lo mejor (lo copiamos) | Lo peor (lo evitamos) |
| --- | --- | --- |
| **EasyPark** | Botón único start/stop y pagas solo los minutos usados; detección automática de zona por GPS; aviso de "has vuelto al coche, ¿paro?" | Comisión por uso poco clara, soporte lento |
| **PayByPhone** | Flujo de 3 toques; recordatorio antes del fin con ampliación desde la notificación; sin cuotas en muchas ciudades | Interfaz algo fría, no busca parkings |
| **Telpark** | Anular denuncias desde la app; ORA + parkings + recargas en una sola app; pago por minuto | Demasiadas secciones, publicidad de servicios |
| **ElParking** | Varias matrículas, empresas y facturas automáticas; integración con el coche | Menús profundos |
| **ParkMobile / SpotHero** | Reserva de plaza en parking con precio cerrado y comparación de precios | Centrados en EE. UU. |
| **Parclick / Parkimeter** | Buscador de parkings con precio total antes de llegar | Solo parkings |
| **Google Maps / Apple Maps** | Mapa limpio, "dónde aparqué", tarjeta inferior deslizable | No pagan ORA en España |
| **Apple Wallet / Google Wallet** | Tique vivo en la pantalla de bloqueo (Live Activity / widget) | No aplica |
| **Bizum / Apple Pay / Google Pay** | Pagar sin teclear tarjeta | No aplica |

## 4. La "mega app": funciones de Cierzo

Prioridad 1 (MVP):
1. **Abrir y aparcar en 2 toques.** La zona se detecta sola, la matrícula está preseleccionada; eliges tiempo y pagas con Apple Pay, Google Pay o Bizum. Sin registro previo: la cuenta se crea con el primer pago.
2. **Modo "pago por uso" (start/stop)**, el de EasyPark: aparcas, te vas y al volver paras; pagas los minutos reales (con el mínimo de 25 min de la tarifa actual, y por minuto cuando entre la nueva ordenanza).
3. **Reloj inteligente de Zaragoza:** sabe el horario regulado y los festivos. Si pagas a las 13:30, te dice "30 min ahora y sigue a las 17:00". Si es sábado, te dice "Gratis, no pagues".
4. **Aviso 10 min antes** con botón "Ampliar 15 min" en la propia notificación (PayByPhone), respetando el máximo de 120/60 min.
5. **Anular denuncias** con el número del boletín (o escaneando el QR): la app calcula si toca 3,50 €, 8 € o 20 € y lo paga (Telpark).
6. **Dónde aparqué** y ruta a pie hasta el coche.

Prioridad 2:
7. Buscador de parkings con precio total para tu estancia y reserva (SpotHero, Parclick).
8. Residentes: distintivo digital, tiques de 1, 5 y 20 días con un toque.
9. Varios vehículos, cuentas de empresa y facturas en PDF automáticas (ElParking).
10. Tique en la pantalla de bloqueo (Live Activity iOS, widget Android) y CarPlay / Android Auto.
11. Detección automática: cuando el móvil se desconecta del Bluetooth del coche dentro de una zona, propone aparcar (EasyPark).

Principios de diseño:
- Una pantalla principal: mapa arriba, tarjeta de acción abajo. Nada de menús profundos.
- Precio siempre visible antes de pagar, sin comisiones escondidas.
- Lenguaje claro: "Pagas 0,70 €, termina a las 17:20" en vez de códigos de sector.
- Accesible: botones de 44 px, alto contraste, modo oscuro, tamaño de letra del sistema.

## 5. Arquitectura propuesta

- **App:** React Native con Expo (una base de código para iOS y Android), mapas con MapLibre, pagos con Stripe (Apple Pay, Google Pay, tarjeta) y Bizum vía Redsys.
- **Backend:** API (Node/TypeScript o Python FastAPI) + PostgreSQL con PostGIS para los polígonos de las zonas; colas para avisos push.
- **Integración obligatoria:** para que el pago sea válido ante el controlador, la app tiene que estar homologada por el Ayuntamiento y conectada al sistema de la concesionaria (consulta de matrícula por los vigilantes). Es el punto crítico del proyecto: sin ese acuerdo es una app de información, no de pago. Con la nueva contrata de 2027 es el momento de pedirlo.
- **Datos:** polígonos de zonas (portal de datos abiertos del Ayuntamiento o planos de Z+M), calendario de festivos locales, tarifas en una tabla configurable para cambiar al pago por minuto sin publicar versión nueva.

## 6. Prototipo

`zgz-parking/index.html` es un prototipo navegable, sin dependencias, que implementa el flujo principal con la lógica real de tarifas, horario y anulación de denuncias. El mapa es esquemático y los parkings y calles son de ejemplo.
