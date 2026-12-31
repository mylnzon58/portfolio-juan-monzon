# Roles Especializados (`Elephant-Goldfish` + `gstack`) sin Conflictos

Combina planificación profunda con auditoría imparcial sin inflar procesos cuando el proyecto no lo necesita.

## 1. Jerarquía Anti-Conflicto

Si en un repositorio conviven skills externas (p. ej. `garrytan/gstack`, `google/elephant-goldfish-model`, `skills.sh` de un framework):
1. **`AGENTS.md` del proyecto y `agent-foundation` siempre mandan** en: gobernanza (`ASK FIRST`/`NEVER`), validación doble lado OWASP, Free-Tier/VPS (`// SCALE-PATH(VPS)`), contraste AA y estética Claro/OLED.
2. Las skills externas aportan **técnicas específicas del stack o etapa**, nunca reemplazan reglas de seguridad ni ordenan commits autónomos.
3. Si dos roles tocan código en paralelo, se les asignan **rutas/directorios sin solapamiento**; jamás dos agentes editan el mismo archivo a la vez.

---

## 2. Ciclo `Elephant` -> `Especialistas` -> `Goldfish`

| Fase | Rol | Qué hace (y qué NO hace) | Cuándo activarlo |
| :--- | :--- | :--- | :--- |
| **1. Elephant** | **Product & Tech Lead** *(contexto largo)* | Pregunta idea de negocio, recorta lo innecesario (Ley de Hick), elige stack/Free Tier vs VPS, diseña puertos y contratos antes de codear. | Siempre al arrancar un proyecto o módulo grande. |
| **2. Especialistas** | **Backend / DB**, **Rendering Optimizer**, **Design & CRO** | Implementan con foco: pooling/índices, RSC/ISR/120Hz sin waterfalls, UI Claro/OLED y copy de ventas sin fricción. | Solo los especialistas necesarios para las capas que toque el proyecto. |
| **3. Goldfish QA** | **Fresh-Context Reviewer & Browser QA** | Subagente **sin memoria del debate previo** que audita diffs/planes desde cero: busca supuestos ocultos, fallos OWASP/IDOR, textos cortados, Claro vs OLED, Safe Areas y flujos vivos en navegador/móvil. | Obligatorio al cerrar hitos grandes, checkout/auth o antes de deploy a prod. |

---

## 3. Prompt Rápido para Lanzar un Revisor `Goldfish` (Contexto Limpio)

Usa esto al final de una etapa importante mediante subagente (`research` / `self` / `browser`):

> "Revisa en contexto limpio sin asumir intenciones previas: (1) ejecuta/verifica `scripts/verify-all.sh`, (2) audita SOLID/DRY/KISS/POLA, división de responsabilidades, ausencia de código duplicado o archivos muertos y conservación intacta de flujos previos, (3) audita validación doble lado, Anti-IDOR, ausencia de secretos y `// SCALE-PATH(VPS)` si hay Serverless, y (4) comprueba UI en Claro y Oscuro OLED verificando contraste AA, Safe Areas y cabecera sin cortes. Reporta únicamente hallazgos reproducibles con archivo y línea."

