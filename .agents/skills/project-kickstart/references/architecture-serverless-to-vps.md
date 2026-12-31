# Arquitectura Dual: Free-Tier Stress-Proof -> VPS / Docker (Dokploy)

Si el sistema vuela sin saturar los límites del Free Tier (Supabase, Vercel, Cloudflare, Firebase), al migrarlo a un VPS con Docker/Dokploy volará todavía más rápido.

## 1. Estructura de Monolito Modular (Agnóstica de Lenguaje)

```text
src/
├── domain/          # Entidades puras, reglas de negocio, errores de dominio y PUERTOS (interfaces)
├── application/     # Casos de uso (orquestan puertos; cero SQL, cero HTTP, cero SDK proveedor)
├── infrastructure/  # Adaptadores concretos (Supabase, Cloudflare, Firebase, Postgres, Redis, S3, MercadoPago)
└── interface/       # Rutas HTTP, Server Actions, Controllers, CLI o UI (validación entrada/salida)
```

**Regla de dependencia y división de responsabilidades:** `interface -> application -> domain <- infrastructure`.
- `interface/` valida entradas/salidas HTTP o renderiza UI (**cero SQL, cero reglas de negocio**).
- `application/` orquesta casos de uso (**cero framework HTTP, cero SDK proveedor**).
- `domain/` concentra entidades, invariantes y puertos puros (**cero dependencias externas**).
- `infrastructure/` implementa adaptadores concretos intercambiablemente.

---

## 1.5 Principios de Ingeniería y Refactorización Segura (Obligatorios)

| Regla | Aplicación concreta en código | Prohibición explícita |
| :--- | :--- | :--- |
| **SOLID** | Clases/módulos pequeños de un solo propósito; depender de interfaces/puertos (`domain/`), no de SDKs concretos | Archivos "dios" de 1.000 líneas mezclando UI, fetch, auth y SQL |
| **DRY (Cero redundancias)** | Extraer un helper compartido o parametrizar variantes con tablas/mapas cuando 2 bloques se parezcan | Copiar y pegar funciones, componentes o scripts con mínimos cambios |
| **KISS** | Retornos tempranos, anidación superficial (`≤ 2–3` niveles), solución más simple que cumpla los requisitos reales | Abstracciones especulativas, patrones rebuscados o microservicios prematuros |
| **POLA (Mínimo Asombro)** | Funciones puras donde aplique, nombres literales que dicen qué hacen y **cero efectos secundarios ocultos** (ej. un `get*` jamás muta DB) | Funciones con nombres inocentes que disparan emails, borran caché o alteran estado |
| **Refactor Quirúrgico** | En proyectos existentes: editar los módulos actuales reutilizando lo que ya funciona sin destruir flujos ni botones vivos | Reescribir todo desde cero sin pedido, o duplicar archivos (`MainV2`, `helpers_new`) |
| **Cero Código Muerto** | Al reemplazar una vista, ruta, util o archivo, **eliminar el viejo en el mismo commit**, junto con imports/variables/flags sin uso | Dejar código viejo comentado, archivos huérfanos o dependencias fantasma |

---

## 2. Mapa de Portabilidad (Serverless <-> VPS / Dokploy)

| Capacidad | Inicio Rápido (Serverless / Free Tier) | Escalado en VPS (Docker / Dokploy) | Puerto en `domain/` |
| :--- | :--- | :--- | :--- |
| **Base de datos** | Supabase Postgres / D1 / Firestore | PostgreSQL 16+ / PostGIS en contenedor | `Repository<T>` + transacciones atómicas |
| **Autenticación** | Supabase Auth / Firebase Auth / Clerk | JWT + OIDC propio / Lucia / BetterAuth | `SessionProvider` (`verifyToken` -> `AuthUser`) |
| **Archivos / Media** | Cloudflare R2 / Supabase Storage | MinIO o S3 compatible + Nginx CDN | `ObjectStoragePort` (`put`, `getSignedUrl`, `delete`) |
| **Colas / Jobs** | Cloudflare Queues / Upstash / Edge cron | Redis + BullMQ / Go workers / Cron | `JobQueuePort` (`enqueue`, `schedule`) |
| **Tiempo Real** | Supabase Realtime / Firestore Streams | WebSocket / SSE propio + Redis PubSub | `EventBusPort` (`publish`, `subscribe`) |
| **Proxy / SSL / Deploy** | Cloudflare Workers / Vercel / Pages | Traefik (Dokploy) + Dockerfile multi-stage | N/A (`Dockerfile` + `.env.example` siempre listos) |

---

## 3. Regla Obligatoria `// SCALE-PATH(VPS):`

Si por velocidad de entrega inicial acoplas un endpoint o función a una facilidad directa del proveedor Serverless:

```text
// SCALE-PATH(VPS): Mover esta query/trigger a PostgresPool + BullMQ worker al migrar a Docker/Dokploy.
```

Esto permite localizar todos los puntos de migración con un simple `grep -rn "SCALE-PATH(VPS)"`.

---

## 4. Base de Datos, Salud del Servicio e Invariantes

1. **Migraciones Incrementales Versionadas:** Nunca edites una migración ya aplicada en producción; crea siempre la siguiente (`001_init.sql`, `002_...`) y evita cambios destructivos sin respaldo.
2. **Índices Multi-Tenant desde el Inicio:** Cuando el proyecto sea multi-tenant, los índices compuestos de consultas frecuentes deben empezar por `(tenant_id, ...)` para no degradarse al crecer.
3. **Seeds Demo Separados de Producción:** Jamás metas datos ficticios o usuarios demo dentro de migraciones de esquema; mantenlos en `seeds/` ejecutables solo bajo entorno dev/demo.
4. **Healthcheck y Apagado Limpio (Dokploy Ready desde Día 1):**
   - Exponer `/healthz` verificando conectividad real de DB/dependencia crítica (retornar `200` / `503`).
   - Manejar `SIGTERM`/`SIGINT` cerrando servidor HTTP y pools de conexión de forma ordenada sin cortar peticiones en curso.
5. **Stateless + Cero Hardcoding + Snapshots Inmutables:** Sin archivos locales persistentes ni estado en RAM; tarifas/reglas configurables desde DB; cada venta/ticket/comprobante guarda su snapshot histórico inmutable; usar alternativas abiertas $0 (OpenStreetMap/OSRM) cuando cumplan igual.
