# UI / UX de Conversión, Ley de Hick y Estética No-IA

Interfaces limpias de alto contraste pensadas para producto real, ventas sin fricción y alejadas de plantillas genéricas de IA.

## 1. Paleta Base Dual y Regla de Contraste WCAG AA

| Token | Modo Claro (Default) | Modo Oscuro (OLED Puro) | Uso |
| :--- | :--- | :--- | :--- |
| `canvas` | `#F5F5F7` | `#000000` | Fondo raíz de la vista (0 desgaste AMOLED en oscuro) |
| `surface` | `#FFFFFF` | `#1C1C1E` | Contenedores agrupados o tarjetas limpias |
| `track` | `#E5E5EA` | `#2C2C2E` | Pistas de tabs segmentados, barras de progreso |
| `hairline` | `#E5E5EA` | `#2C2C2E` | Divisores finos de `1px` |
| `text_primary` | `#1D1D1F` | `#F5F5F7` | Títulos, botones y dato principal (`>15:1`) |
| `text_secondary` | `#6E6E73` | `#98989D` | Subtítulos, etiquetas, ejes (`>=4.5:1` AA) |
| `text_tertiary` | `#AEAEB2` | `#636366` | **SOLO** placeholders/hints no críticos o estado disabled |
| `accent` | `#007AFF` | `#0A84FF` | **Único** color interactivo principal |
| `status_ok` | `#248A3D` | `#30D158` | Feedback real de éxito (nunca adorno) |

- **Regla estricta de legibilidad:** Jamás uses `text_tertiary` sobre texto que el usuario deba leer, enlaces ni botones activos; todo texto legible debe cumplir contraste **WCAG AA (`≥ 4.5:1`)**.
- Incluye **Tema Claro por defecto + toggle Claro/Oscuro accesible** (o sincronizado con sistema + override manual).

---

## 2. Anti-AI-Slop, Anti-Overboxing y Ventas Cero Fricción

- **Cero "AI Slop":** Sin tarjetas dentro de tarjetas, sin fondos zinc azulados, sin sombras flotantes pesadas, sin gradientes neón gratuitos ni bordes laterales decorativos (`border-l-4`).
- **Protagonista Directo sobre el Lienzo:** El elemento central respira directo sobre `canvas` a ancho completo. En piezas 3D o gráficos custom usa sombreado direccional suave y sombra de contacto, cero wireframes negros.
- **Ley de Hick y Conversión:** Una acción principal evidente por pantalla, máx. 2–3 planes/tabs en comparativas, **regla de los 3 clics**, entrada en 1 paso y precios transparentes en moneda real del usuario (sin renovaciones ocultas).
- **SEO, OpenGraph y Velocidad Web (cuando sea web pública/landing):** Incluye `<title>`, `description`, `og:title`, `og:description`, `og:image`, jerarquía semántica (`h1` único, `main`, `button`), dimensiones explícitas en imágenes/media (cero CLS / salto de layout) y formatos ligeros (WebP/AVIF).

---

## 3. Ley de Fitts, Tipografía, Safe Areas y Orientación

- **Ley de Fitts:** Botones `≥44px` de alto táctil, etiquetas en **una sola línea centrada (`whitespace-nowrap`)**, cabeceras protegidas contra saltos de línea/colisión con chips vecinos y **Tooltips** en botones de íconos y acciones de tabla.
- **Cifras Tabulares (`tabular-nums` / `tnum`):** Todo contador, precio, porcentaje o reloj vivo usa ancho fijo numérico para cero temblor horizontal.
- **Contexto Pasivo:** Detecta país/idioma/moneda/pasarela por señales pasivas del entorno antes de pedir permisos invasivos.
- **Safe Areas y Horizontal con Intención:** Respeta `env(safe-area-inset-*)` / `WindowInsets` (status bar, notch, barra de navegación de 3 botones o gestos). Al girar a horizontal o pantalla ancha, reorganiza la vista con sentido (escena inmersiva ocultando chrome secundario hasta interactuar) en lugar de estirar verticalmente.
- **Audio/Animaciones:** Desbloquea `AudioContext` en el primer gesto real del usuario y pausa animaciones continuas cuando la app/pestaña pierde foco.

---

## 5. Ecosistema UI Recomendado 100% Gratis (Cero Dependencia de Bancos Pagos)

En **Etapa 0**, sugiere solo la base acorde al stack elegido (código propio, bundle liviano y $0 en licencias):

| Stack | Base recomendada (Editable / Open Source) | Acabado visual y referencias libres |
| :--- | :--- | :--- |
| **Web / Next.js / React** | **`shadcn/ui` + `Base UI`** (código en tu repo, tokens Claro/OLED directos) | **Origin UI** (variantes pro), **Magic UI** (solo Hero/conversión), **Godly** / **Screenlane** |
| **Android Nativo (Kotlin)** | **Material 3 (`m3.material.io`) / Compose M3** o vistas nativas ligeras | Motion *spring* M3 Expressive + capturas reales / **PixlPin** / **Appshots** |
| **Flutter** | **Forui** (estética limpia estilo `shadcn/ui`) | **`material_3_expressive` / `m3e_core`** + **PixlPin** / **Appshots** |
| **Skills de diseño ($0)** | `Nutlope/hallmark` (anti-AI-slop) · `nextlevelbuilder/ui-ux-pro-max-skill` | Usar vía `skills.sh` respetando siempre `AGENTS.md` |
