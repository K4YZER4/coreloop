# Slice 1 — Contrato Compartido de Cursos (`@coreloop/schema`)

## 1. Objetivo
Definir la **Fuente Única de Verdad** del formato de un curso de `CoreLoop` usando **Zod** (Discriminated Union) y **TypeScript**, junto con un validador que devuelva errores legibles para que el agente de IA se autocorrija automáticamente. Este paquete será reutilizado por el Frontend (Slice 2), Backend NestJS (Slice 3) y Servidor MCP (Slice 4).

## 2. Alcance
- **Sí:**
  - Configuración base del monorepo `pnpm` (`packages/schema`).
  - Esquema Zod estricto para `CreateCourseInput` con los **7 tipos de partes**.
  - Función `validateCourseInput(input)` con límite de tamaño (200 KB) y respuesta `llmFeedback`.
  - Un JSON fixture de ejemplo real que use los 7 tipos de tarjetas (listo para el Slice 2).
  - Suite de tests unitarios con **Jest** cubriendo casos válidos y negativos.
- **No:**
  - Nada de base de datos, Prisma, `id`, `idUsuario` ni `createdAt`.
  - Nada de NestJS, Next.js ni servidor MCP todavía.

## 3. Stack del Slice 1
- Monorepo: `pnpm` workspaces
- Lenguaje / Validación: `TypeScript` + `Zod`
- Testing: `Jest` (`ts-jest`) — consistente con el backend en NestJS

## 4. Contrato Exacto (`CreateCourseInput`)

### Cabecera del curso
- `nombre`: string (1–120 chars)
- `descripcion`: string (1–500 chars)
- `tiempoTotalMin`: entero (1–300)
- `partes`: array (1–30 elementos), con `orden` **estrictamente consecutivo `1..N`** (sin huecos ni duplicados).

### Discriminated Union por `tipo` (los 7 tipos del MVP)
1. **`LECTURA`** *(el audio TTS nativo lee esta tarjeta)*
   - `title` (1–120), `markdown` (1–4000)
   - `mermaidDiagram?`: string nullable (1–3000, debe iniciar con encabezado Mermaid válido)
   - `codeSnippet?`: `{ language, code }` nullable
   - `table?`: `{ headers: string[], rows: string[][] }` nullable (cada fila debe coincidir en columnas con `headers`)
2. **`OPCION_MULTIPLE`**
   - `question`, `options: Array<{ text: string, isCorrect: boolean }>` (2–4 opciones, **exactamente 1** con `isCorrect: true`), `explanation`
3. **`CAZA_BUG`**
   - `prompt`, `language`, `code` (1–25 líneas), `bugLine` (`1 <= bugLine <= totalLineasDeCode`), `explanation`
4. **`ORDENAR_PASOS`**
   - `prompt`, `correctOrder` (3–6 strings únicos), `explanation`
5. **`COMPLETAR_HUECO`**
   - `prompt`, `template` (debe contener **exactamente un** marcador `___`), `options: Array<{ text: string, isCorrect: boolean }>` (2–5 opciones, **exactamente 1** con `isCorrect: true`), `explanation`
6. **`EMPAREJAR`**
   - `prompt`, `pairs` (3–5 objetos `{ left, right }`, sin duplicados en `left` ni en `right`), `explanation`
7. **`VERDADERO_FALSO`**
   - `statement`, `isTrue` (boolean), `explanation`

### Salida de `validateCourseInput(input: unknown)`
- Si pasa: `{ ok: true, data: CourseInput }`
- Si falla: `{ ok: false, errors: [{ path, message }], llmFeedback: string }`

## 5. Casos Negativos Obligatorios (Tests en Jest)
1. Payload serializado mayor a **200 KB** → rechazado antes de correr Zod.
2. `partes` vacío (`[]`) o con más de **30 partes** → rechazado.
3. `orden` duplicado o **no consecutivo** (ej. `[1, 3]`) → rechazado.
4. **Regla pedagógica:** curso cuya primera parte (`orden: 1`) no es `LECTURA` → rechazado.
5. `OPCION_MULTIPLE` o `COMPLETAR_HUECO` con `0` o `2+` opciones marcadas como `isCorrect: true` → rechazado.
6. `CAZA_BUG` con `bugLine < 1` o `bugLine > cantidad de líneas reales de code` → rechazado.
7. `COMPLETAR_HUECO` cuyo `template` tiene `0` o `2+` marcadores `___` → rechazado.
8. `EMPAREJAR` con menos de 3 pares o con valores duplicados en `left`/`right` → rechazado.
9. `LECTURA` con `table` donde una fila tiene distinto número de columnas que `headers` → rechazado.
10. **Seguridad / XSS:** cualquier texto de interfaz, `markdown` o `mermaidDiagram` con `javascript:`, `data:text/html`, `<script`, `onerror=` u `onload=`, o `mermaidDiagram` sin encabezado válido → rechazado. *(Excepción consciente: `codeSnippet.code` y `CAZA_BUG.code` permiten ejemplos educativos de `<script>`/`onerror=` porque el frontend los renderiza escapados dentro de `<pre><code>`).*

## 6. Definición de Terminado (DoD)
- `pnpm run typecheck` pasa sin errores.
- `pnpm run test` (Jest) pasa en verde probando 1 curso válido con los 7 tipos + los 10 casos negativos.
- El paquete usa `TextEncoder` (sin `Buffer` de Node) para funcionar igual en navegador y backend.
