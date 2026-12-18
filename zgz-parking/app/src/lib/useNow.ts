import { useEffect, useState } from 'react';

/** Hora actual que se refresca cada `ms` milisegundos. */
export function useNow(ms = 15000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
