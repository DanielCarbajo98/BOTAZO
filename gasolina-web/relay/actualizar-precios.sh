#!/usr/bin/env bash
# Descarga los precios del Ministerio y los publica en /var/www/precios/estaciones.json.
# Solo sustituye el fichero si la descarga es válida (más de 5000 gasolineras),
# así la web nunca recibe un JSON roto o vacío.
set -euo pipefail

OUT_DIR="${OUT_DIR:-/var/www/precios}"
URLS=(
  ${PRECIOS_URL:-}
  "https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/"
  "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/"
)

mkdir -p "$OUT_DIR"
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

for url in "${URLS[@]}"; do
  if curl -fsS --compressed -m 120 -H "Accept: application/json" -o "$TMP" "$url"; then
    if n=$(python3 -c '
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8-sig"))
n = len(d.get("ListaEESSPrecio") or [])
print(n)
sys.exit(0 if n > 5000 else 1)
' "$TMP"); then
      install -m 644 "$TMP" "$OUT_DIR/estaciones.json.new"
      mv -f "$OUT_DIR/estaciones.json.new" "$OUT_DIR/estaciones.json"
      echo "$(date -Is) OK $n gasolineras desde $url"
      exit 0
    fi
  fi
  echo "$(date -Is) FALLO $url" >&2
done
exit 1
