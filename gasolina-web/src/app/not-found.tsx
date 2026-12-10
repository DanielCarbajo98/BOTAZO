import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Página no encontrada</h1>
      <p className="lead">
        No encontramos esa provincia o municipio. <Link href="/">Vuelve a la portada</Link>.
      </p>
    </>
  );
}
