# Seguridad OWASP, Doble Validación y Tests Críticos

Nunca confíes en ningún dato que cruce la red desde el navegador, app móvil o webhook externo.

## 1. Validación JSON / Contratos en Doble Lado

1. **Lado Cliente (UX + Type-Safety):** Tipado estricto (`TypeScript strict`, Zod/Valibot/JSON Schema/clases tipadas) para feedback instantáneo y estados limpios en UI.
2. **Lado Servidor / Backend (Autoridad Única):**
   - Cada endpoint, Edge Function o Server Action re-valida el JSON completo contra esquema estricto.
   - **Lista blanca estricta (`strict()` / pick explícito):** descarta o rechaza campos manipulados (`role`, `tenant_id`, `price`, `is_admin`, `discount`).
   - **Precios, totales y permisos se recalculan SIEMPRE en servidor** desde la base de datos.

---

## 2. Checklist OWASP Obligatorio por Endpoint

- **Anti-IDOR & Multi-Tenancy (cuando aplique):** Exige `userId` y `tenantId` de la sesión verificada en servidor y fíltralos en SQL/ORM (`WHERE id = $1 AND tenant_id = $2`) + RLS cuando el motor lo soporte.
- **SQL Injection y XSS:** 100% consultas parametrizadas / ORM tipado; escapado estricto (`escapeHtml()`) en DOM/plantillas/tickets; cero inyección HTML sin sanitizar.
- **Cabeceras, CORS y Rate Limit:** Helmet/CSP/HSTS, CORS restringido a orígenes explícitos y rate limit en auth, checkout y webhooks.
- **Cero Secretos en Código y Trazabilidad Segura:** Secretos solo en `.env` (`.gitignore`); propagar **`x-request-id`** en logs estructurados JSON sin filtrar stack traces ni secretos al cliente.

---

## 3. Pagos, Webhooks y Concurrencia Crítica

1. **Idempotencia:** Índice único en `idempotency_key` o `external_payment_id`.
2. **Lock Atómico de Estado:** En cambios de saldo, cupos o FSM, transacción DB con `SELECT ... FOR UPDATE` o actualización condicionada (`WHERE status = 'pending'`).
3. **Doble Verificación Webhook + API Síncrona:** Verificar firma criptográfica (`x-signature`, `stripe-signature`) + consultar el estado real en la API del proveedor (`GET`) antes de acreditar + tarea de reconciliación como fallback.

---

## 4. Higiene de Sesión y 3 Tests Obligatorios

- **Cero Datos Falsos & Limpieza al Logout:** Cuentas autenticadas nunca ven mocks. Al cerrar/cambiar sesión, limpiar estado en memoria, `localStorage`, `sessionStorage` e IndexedDB/caché local.
- **3 Tests Mínimos cuando exista Auth, Multi-tenant o Pagos:**
  1. **Anti-IDOR:** Tenant A intentando leer/modificar recurso de Tenant B -> rechazo (`403` o `404`).
  2. **Payload Tamper:** Enviar `price=0` o `role=admin` en JSON de entrada -> rechazado o ignorado con recálculo autoritativo.
  3. **Webhook / Pago Duplicado:** Reenviar exactamente el mismo evento 2 veces -> procesado 1 sola vez sin doble saldo/pedido.
