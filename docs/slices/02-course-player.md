# Slice 2 — Course Player Móvil PWA (`apps/web`)

## 1. Objetivo
Construir el reproductor interactivo mobile-first de `CoreLoop` en **Next.js (App Router) + Tailwind CSS** consumiendo directamente el contrato `@coreloop/schema` (Slice 1) y el curso de prueba `sample-course.json`, para validar la experiencia real de estudio en celular con los **7 tipos de tarjetas**, audio TTS nativo y diagramas Mermaid con zoom.

## 2. Alcance
- **Sí (Slice 2):**
  - App Next.js (`apps/web`) mobile-first (`360px–430px` centrada en escritorio) con manifiesto PWA básico (`manifest.webmanifest`).
  - Paleta oficial de marca (modo oscuro en MVP, con CSS variables listas para modo claro en V2).
  - Validación del curso al cargar usando `validateCourseInput` de `@coreloop/schema`.
  - Barra de progreso superior (`tarjeta actual / total`) y botón opcional de **Saltar** (`SALTADO`).
  - Render seguro de los **7 tipos de tarjetas**:
    1. `LECTURA`: Markdown seguro, diagrama Mermaid vertical con modal de zoom, bloque de código escapado, tabla comparativa y botón **▶ Escuchar** (Web Speech API / TTS nativo).
    2. `OPCION_MULTIPLE`: opciones revueltas en pantalla usando `{ text, isCorrect }`.
    3. `CAZA_BUG`: código numerado línea por línea; tocar la línea exacta con el bug.
    4. `ORDENAR_PASOS`: soporte híbrido de **agarrar y deslizar** (táctil/mouse) **+ botones `↑` / `↓`**.
    5. `COMPLETAR_HUECO`: frase/comando con hueco `___` resaltado y fichas revueltas para tocar.
    6. `EMPAREJAR`: dos columnas revueltas para emparejar pares con taps.
    7. `VERDADERO_FALSO`: afirmación + botones Verdadero / Falso.
  - **Regla de evaluación:** obliga a **acertar** para avanzar (al fallar muestra feedback de error y permite reintentar; al acertar muestra la explicación y habilita **Continuar**).
  - Pantalla de resumen final (tarjetas completadas, saltadas, precisión al primer intento y botón para reiniciar).
- **No (fuera de Slice 2):**
  - Sin backend NestJS, sin Supabase/Prisma, sin login/usuarios y sin servidor MCP todavía.
  - Sin modo claro todavía (solo modo oscuro en MVP).

## 3. Stack y Sistema Visual del Slice 2
- **Framework:** Next.js (App Router) + React + TypeScript + Tailwind CSS
- **Contrato compartido:** `@coreloop/schema` (workspace dependency, cero tipos duplicados)
- **Renderizado seguro:** `react-markdown` (sin `rehype-raw`) + `mermaid` (`securityLevel: 'strict'`) + Web Speech API nativa
- **Paleta oficial (Modo Oscuro MVP):**
  - Fondo base (`--bg`): `#0F171A`
  - Superficie de tarjeta (`--surface`): `#162228`
  - Secundario / acento estructural (`--slate`): `#315762` (Dark Slate)
  - Acento principal / CTAs / progreso (`--primary`): `#E9631A` (Orange)
  - Texto principal (`--text`): `#EFEFEF` (Flash White)
  - Texto secundario (`--text-muted`): `#A8BDC4`
  - Estados semánticos: Éxito `#22C55E`, Error `#EF4444`

## 4. Reglas de Seguridad y UX en Cliente
- **Anti-XSS en Markdown:** prohibido `dangerouslySetInnerHTML` y prohibido `rehype-raw`; todo HTML embebido se muestra como texto inofensivo.
- **Anti-XSS y estabilidad en Mermaid:** inicializado con `securityLevel: 'strict'` y envuelto en manejo de errores (si un diagrama falla al renderizar, muestra aviso limpio y no tumba la lección).
- **Bloques de código (`codeSnippet` y `CAZA_BUG`):** renderizados escapados en `<pre><code>`, permitiendo estudiar ejemplos educativos de `<script>` o `onerror=` sin ejecutarlos.
- **TTS nativo seguro:** si el navegador no soporta `window.speechSynthesis`, el botón de audio se oculta/desactiva limpiamente y al cambiar de tarjeta se detiene cualquier audio activo (`speechSynthesis.cancel()`).

## 5. Casos Negativos y Verificación Obligatoria
1. Si el JSON de entrada falla `validateCourseInput`, se muestra una pantalla de error clara con la lista de issues (sin crash).
2. Si un `mermaidDiagram` tiene sintaxis inválida al renderizar, el visor muestra fallback amigable y permite continuar.
3. Si el usuario falla una pregunta, **no** se habilita el botón **Continuar** hasta que acierte (a menos que pulse **Saltar**).
4. Al cambiar de tarjeta mientras suena el audio TTS, el audio se detiene automáticamente.
5. `OPCION_MULTIPLE` y `COMPLETAR_HUECO` muestran las opciones en orden aleatorio (sin errores de hidratación SSR) respetando `isCorrect`.

## 6. Definición de Terminado (DoD)
- [ ] `pnpm run typecheck` pasa en 0 errores (en `@coreloop/schema` y `apps/web`).
- [ ] `pnpm run test` (Jest en `@coreloop/schema`) sigue en 12/12 verde.
- [ ] `pnpm --filter @coreloop/web run build` compila limpio para producción.
- [ ] Verificación visual en navegador móvil (`390x844`) recorriendo las 7 tarjetas hasta la pantalla final.
