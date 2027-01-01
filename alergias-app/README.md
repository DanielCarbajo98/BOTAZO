# Traza

Web app para saber si un producto lleva tus alérgenos: guardas las alergias una vez,
escaneas el código de barras y ves si los contiene, si puede tener trazas o si faltan datos.

Publicada en <https://danielcarbajo98.github.io/BOTAZO/alergias-app/>.
Análisis de apps similares: [docs/analisis-competencia.md](docs/analisis-competencia.md).

## Uso

```bash
npm start   # http://localhost:8080
npm test
```

Son archivos estáticos, sin compilación. En el móvil, la cámara necesita **HTTPS**.

| Archivo | Qué hace |
|---|---|
| `index.html`, `landing.js` | Portada con demostración |
| `app.html`, `app.js` | La app: escanear, productos, alergias y tarjeta |
| `allergens.js` | Detección. Ante la duda, avisa |
| `verdict.js` | Muestra el resultado y subraya el motivo |
| `store.js`, `transfer.js` | Datos del dispositivo y paso a otro móvil |
| `card.js`, `card-view.js` | Tarjeta para restaurantes en 6 idiomas |
| `update.js`, `version.txt` | Actualización automática |

**Al publicar cambios hay que subir el número de `version.txt`.** Así los móviles descargan
la versión nueva al abrir la app. Un archivo `.js` nuevo también va en la lista de `update.js`.

## Límites

- Los datos son de [Open Food Facts](https://es.openfoodfacts.org) (ODbL), aportados por
  voluntarios: pueden faltar o estar anticuados.
- El texto se entiende en español, inglés y francés. En otros idiomas solo se puede confirmar
  un alérgeno, nunca descartarlo.
- Los ingredientes escritos a mano solo se buscan si la ficha está en español.
- «No se ha detectado» no significa «seguro». Hay que leer siempre la etiqueta.
- Las alergias y el historial viven en el navegador: se pierden si se borran sus datos.
