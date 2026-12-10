#!/usr/bin/env bash
# Instala el "relay" de precios en un VPS Ubuntu/Debian ALOJADO EN ESPAÑA.
# Uso (como root):  bash setup.sh            -> usa <tu-ip>.sslip.io con HTTPS automático
#                   bash setup.sh datos.midominio.es   -> usa tu propio subdominio
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then echo "Ejecuta como root (sudo bash setup.sh)"; exit 1; fi
cd "$(dirname "$0")"

echo "==> Comprobando que la API del Ministerio responde desde este servidor..."
code=$(curl -s -o /dev/null -m 60 -w "%{http_code}" \
  https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/Listados/Provincias/ || true)
if [ "$code" != "200" ]; then
  echo "La API devuelve '$code' desde este servidor. Este VPS no sirve (¿no está en España?)."
  exit 1
fi
echo "    OK (200)"

echo "==> Instalando Caddy (servidor web con HTTPS automático)..."
apt-get update -y
apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gnupg python3 cron
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update -y
apt-get install -y caddy

HOST="${1:-}"
if [ -z "$HOST" ]; then
  IP=$(curl -4 -s https://api.ipify.org)
  HOST="${IP//./-}.sslip.io"
fi

echo "==> Instalando el script de descarga..."
install -m 755 actualizar-precios.sh /usr/local/bin/actualizar-precios.sh
/usr/local/bin/actualizar-precios.sh

echo "*/15 * * * * root /usr/local/bin/actualizar-precios.sh >> /var/log/precios.log 2>&1" > /etc/cron.d/precios
chmod 644 /etc/cron.d/precios

cat > /etc/caddy/Caddyfile <<CADDY
$HOST {
	root * /var/www/precios
	encode zstd gzip
	header Cache-Control "public, max-age=300"
	header Access-Control-Allow-Origin *
	file_server
}
CADDY
systemctl enable --now cron caddy
systemctl reload caddy

if command -v ufw >/dev/null && ufw status | grep -q active; then
  ufw allow 80/tcp && ufw allow 443/tcp
fi

echo
echo "==> Listo. En Vercel pon esta variable de entorno:"
echo "    FUEL_API_URL=https://$HOST/estaciones.json"
echo "    (puede tardar 1 minuto en emitirse el certificado HTTPS)"
