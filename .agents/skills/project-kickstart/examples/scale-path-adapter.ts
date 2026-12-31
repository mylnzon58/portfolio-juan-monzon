// Referencia mínima agnóstica de framework:
// 1) Validación estricta doble lado (contrato tipado)
// 2) Puerto en domain/ independiente del proveedor
// 3) Adaptador Serverless rápido con trazabilidad explícita a VPS/Dokploy

export interface CreateOrderInput {
  tenantId: string;
  productId: string;
  quantity: number;
  idempotencyKey: string;
}

export interface OrderSnapshot {
  id: string;
  tenantId: string;
  unitPriceCents: number; // Calculado desde DB en servidor, nunca del cliente
  totalCents: number;
  currency: "ARS" | "USD";
  createdAtIso: string;
}

/** Contrato en interface/ & reutilizable para feedback en cliente; el servidor vuelve a validarlo siempre. */
export function parseCreateOrderPayload(raw: unknown): Omit<CreateOrderInput, "tenantId"> {
  if (typeof raw !== "object" || raw === null) throw new Error("INVALID_PAYLOAD");
  const body = raw as Record<string, unknown>;
  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  const quantity = typeof body.quantity === "number" ? body.quantity : NaN;
  const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";

  if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new Error("VALIDATION_ERROR");
  }
  if (idempotencyKey.length < 8) {
    throw new Error("MISSING_IDEMPOTENCY_KEY");
  }
  return { productId, quantity, idempotencyKey };
}

/** Puerto puro en domain/: cero menciones a Supabase, Firebase, Cloudflare o Postgres. */
export interface OrderRepositoryPort {
  createWithAtomicStockCheck(input: CreateOrderInput): Promise<OrderSnapshot>;
}

/** Adaptador rápido inicial (ej. Supabase / Edge) listo para migrar sin tocar application/ ni domain/. */
export class ServerlessOrderRepository implements OrderRepositoryPort {
  async createWithAtomicStockCheck(input: CreateOrderInput): Promise<OrderSnapshot> {
    // SCALE-PATH(VPS): Reemplazar llamada RPC de proveedor serverless por
    // transacción directa en PostgresPool (`BEGIN` + `SELECT ... FOR UPDATE` + `INSERT`)
    // desplegada en Docker / Dokploy cuando escale el tráfico.
    throw new Error(`Implementar con MCP/SDK del proveedor para ${input.tenantId}`);
  }
}

