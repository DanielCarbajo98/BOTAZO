/**
 * Capa de pagos. En producción: Stripe (Apple Pay, Google Pay, tarjeta) y Bizum vía Redsys,
 * llamando SIEMPRE al backend, que valida el importe con las mismas reglas de tariff.ts
 * y registra el tique en el sistema de la concesionaria.
 */
export type PaymentMethod = 'Apple Pay' | 'Google Pay' | 'Bizum' | 'Tarjeta';

export interface PaymentRequest {
  amount: number;
  concept: string;
  method: PaymentMethod;
}

export interface PaymentResult {
  ok: boolean;
  reference?: string;
  error?: string;
}

export interface PaymentProvider {
  charge(req: PaymentRequest): Promise<PaymentResult>;
}

/** Proveedor simulado para desarrollo: no cobra nada. */
export const mockProvider: PaymentProvider = {
  async charge(req) {
    await new Promise((r) => setTimeout(r, 600));
    if (req.amount < 0) return { ok: false, error: 'Importe no válido' };
    return { ok: true, reference: 'DEMO-' + Date.now().toString(36).toUpperCase() };
  },
};

export const payments: PaymentProvider = mockProvider;
