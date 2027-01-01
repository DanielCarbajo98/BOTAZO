# Escáner de alérgenos

Web app para el móvil: marcas tus alergias, escaneas el código de barras y te dice
si el producto las contiene, si puede llevar trazas o si faltan datos.

- Los 14 alérgenos de declaración obligatoria en la UE, nuez por separado e ingredientes propios.
- Datos de productos: [Open Food Facts](https://es.openfoodfacts.org) (licencia ODbL).
- El perfil se guarda solo en el dispositivo. A Open Food Facts se envía el código, no las alergias.

## Uso

```bash
npm start   # http://localhost:8080
npm test
```

Son archivos estáticos, sin compilación. Para usar la cámara desde un móvil hay que
servirla por **HTTPS**.

## Límites

- Los datos los aportan voluntarios: pueden faltar o estar anticuados.
- La búsqueda en el texto entiende español, inglés y francés. En otros idiomas solo puede
  confirmar un alérgeno, nunca descartarlo (resultado «No se puede saber»).
- «No se han detectado» no significa «seguro». Hay que leer siempre la etiqueta.

## Publicación

Con GitHub Pages (Settings → Pages → Deploy from a branch, carpeta `/ (root)`), la app
queda en `https://danielcarbajo98.github.io/BOTAZO/alergias-app/`.

Al publicar cambios hay que subir el número de `version.txt`: así los móviles que ya
tenían la app descargan la nueva versión al abrirla.
