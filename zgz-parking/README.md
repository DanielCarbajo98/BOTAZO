# Cierzo · aparca en Zaragoza

Prototipo de una app de estacionamiento regulado (zona azul ESRO y zona naranja ESRE) para Zaragoza, pensada para ser más fácil que la app oficial actual (Zaragoza ApParca).

- `index.html`: prototipo navegable, un solo archivo, sin dependencias. Ábrelo en el navegador (mejor en el móvil).
- `docs/ANALISIS.md`: análisis de EasyPark, PayByPhone, Telpark, ElParking, SpotHero/ParkMobile, Parclick y Google Maps, qué copiamos de cada una, funciones priorizadas y arquitectura propuesta.

## Qué funciona en el prototipo

- Mapa esquemático con zonas azules y naranjas: tocas una y se rellena todo.
- Tarifas oficiales de Z+M (dic. 2026), máximo 2 h en azul y 1 h en naranja.
- Horario real (L–V 9–14 y 17–20) y festivos de Zaragoza: el reloj del tique se para de 14 a 17, por la noche y en festivos; en fin de semana avisa de que es gratis.
- Dos modos: tiempo fijo, o pago por uso (aparcas y pagas los minutos al parar).
- Tique activo con cuenta atrás, aviso 10 min antes con botón "+15 min", ampliar y terminar.
- Anulación de denuncias: calcula 3,50 €, 8 € o 20 € según motivo y hora.
- Parkings cercanos con precio total y reserva, varios vehículos, modo residente e historial.

Calles, mapa y parkings son datos de ejemplo. No se cobra nada.

## Siguiente paso

Pasar a React Native (Expo) con mapa real (MapLibre) y polígonos oficiales de zonas, pagos con Stripe y Bizum, y pedir la homologación al Ayuntamiento para que los vigilantes vean los tiques (ver `docs/ANALISIS.md`, sección 5).
