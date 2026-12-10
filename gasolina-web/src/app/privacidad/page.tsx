import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Privacidad y cookies", robots: { index: false } };

export default function Privacidad() {
  return (
    <div className="prose">
      <h1>Política de privacidad y cookies</h1>
      <p>
        <em>
          Texto base orientativo. Antes de publicar con anuncios, revísalo y completa los datos del titular
          (nombre/razón social, NIF y email de contacto).
        </em>
      </p>
      <h2>Responsable</h2>
      <p>{SITE_NAME}. Contacto: [email de contacto].</p>
      <h2>Datos que tratamos</h2>
      <ul>
        <li>
          <strong>Ubicación:</strong> si usas «Cerca de mí», tu navegador nos envía coordenadas aproximadas solo para
          calcular las gasolineras cercanas. No se guardan ni se asocian a ti.
        </li>
        <li>
          <strong>Cookies publicitarias:</strong> si las aceptas, Google AdSense y sus socios pueden usar cookies para
          mostrar anuncios personalizados y medir su rendimiento. Más info:{" "}
          <a href="https://policies.google.com/technologies/ads?hl=es" target="_blank" rel="noopener">
            cómo usa Google las cookies en publicidad
          </a>
          .
        </li>
        <li>
          <strong>Preferencias:</strong> guardamos en tu navegador (localStorage) tu elección sobre cookies.
        </li>
      </ul>
      <h2>Cambiar tu consentimiento</h2>
      <p>
        Puedes borrar los datos del sitio en tu navegador y la próxima visita se te volverá a preguntar. También puedes
        desactivar la publicidad personalizada en{" "}
        <a href="https://adssettings.google.com" target="_blank" rel="noopener">adssettings.google.com</a>.
      </p>
      <h2>Origen de los precios</h2>
      <p>
        Los precios proceden del servicio público del Ministerio para la Transición Ecológica y el Reto Demográfico.
        Pueden existir diferencias con el surtidor; el precio válido es siempre el de la gasolinera.
      </p>
    </div>
  );
}
