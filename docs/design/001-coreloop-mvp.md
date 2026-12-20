# Design Doc: CoreLoop — MVP (V1)

## 1. Contexto y Objetivo

`CoreLoop` es una plataforma móvil (PWA) de aprendizaje interactivo estilo Duolingo bajo el modelo **Bring Your Own AI (BYOAI)**. Permite conectar cualquier agente de IA que soporte **MCP** (en fase inicial: Gemini y Antigravity) para que la propia IA del usuario diseñe, valide e inyecte cursos estructurados (lecturas con diagramas, código, audio TTS y preguntas) con costo de inferencia $0 para la plataforma.

## 2. Alcance

- **Sí (MVP):**
  - Autenticación básica de usuarios y generación de token temporal desde el celular para vincular su agente vía MCP.
  - Contrato compartido (Zod) para cursos con tarjetas enriquecidas y validación estricta.
  - Reproductor móvil (PWA) con render de Markdown, diagramas Mermaid, código, audio TTS nativo y ejercicios interactivos.
  - Persistencia de cursos y registro de progreso del usuario en PostgreSQL (Supabase).
  - Servidor MCP con ciclo de autocorrección ante errores de validación.
- **No (V2+):**
  - Pagos / suscripciones.
  - Biblioteca pública comunitaria.
  - Preguntas abiertas con revisión asíncrona por IA.
  - Modo offline completo con sincronización IndexedDB.

## 3. Arquitectura y Flujos

### Flujo 1: Creación de curso desde el Agente (MCP)

```text
Agente IA --(MCP: create_course + Bearer token)--> MCP Server --(Valida token + Zod)--> ¿Válido?
  ├── NO --> responde { isError: true, errores exactos } --> Agente corrige y reintenta
  └── SÍ --> INSERT en Supabase (Course + CoursePart) --> responde { isError: false, courseId }
```

### Flujo 2: Estudio y progreso en el celular (REST API)

```text
Usuario (PWA) --(GET /api/courses)--> API --> Supabase --> 200 OK (Cursos + progreso)
Usuario (PWA) --(POST /api/courses/:id/progress)--> API --> Supabase --> 200 OK (Avance guardado)
```

## 4. Modelo de Datos y Contrato

### Enums

- `EstadoProgreso`: `PENDIENTE`, `SALTADO`, `COMPLETADO`
- `TipoParte`: `LECTURA`, `PREGUNTA`, `EXAMEN` _(el audio TTS nativo es una capacidad de cualquier tarjeta de `LECTURA`, no un tipo separado)_

### Tablas (PostgreSQL / Supabase)

- **`Usuario`**: `id` (UUIDv7, PK), `email` (unique), `createdAt`.
- **`McpToken`**: `id` (UUIDv7, PK), `idUsuario` (FK), `tokenHash` (SHA-256, unique), `expiresAt`, `revokedAt`, `createdAt`.
- **`Curso`**: `id` (UUIDv7, PK), `idUsuario` (FK), `nombre`, `descripcion`, `tiempoTotalMin` (Int), `createdAt`.
- **`ParteCurso`**: `id` (UUIDv7, PK), `idCurso` (FK), `orden` (Int, `UNIQUE(idCurso, orden)`), `tipoParte` (enum), `payload` (`JSONB`).
- **`Progreso`**: `id` (UUIDv7, PK), `idUsuario` (FK), `idCurso` (FK), `idParteCurso` (FK), `estado` (enum), `esCorrecta` (Boolean nullable), `updatedAt`, `UNIQUE(idUsuario, idParteCurso)`.

## 5. Seguridad, Límites y Fallos

- **Autenticación MCP:** el token temporal se almacena solo como hash SHA-256 (`McpToken.tokenHash`), se valida en servidor y puede revocarse desde la app.
- **Anti-XSS real:**
  - Bloquear esquemas peligrosos (`javascript:`, `data:text/html`) y tags `<script>` en entradas.
  - En frontend, renderizar Markdown sin HTML crudo (`react-markdown` sin `rehype-raw`) e inicializar Mermaid con `securityLevel: 'strict'`.
- **Rate Limit:** máximo 1 curso cada 3 minutos por usuario (en creación vía MCP/API).
- **Límites de tamaño (Anti-DoS y control de IA):** máximo `200 KB` por payload, máximo `30 partes` por curso y límites de longitud por campo en Zod.
- **Tenancy:** cada consulta de cursos y progreso filtra siempre por `idUsuario` extraído de la sesión/token verificado (nunca del body).

## 6. Plan de Slices y Trade-offs

### Slices de implementación

- **Slice 1 — Contrato compartido:** Esquema Zod (`Discriminated Union`), tipos TypeScript compartidos entre MCP/API/Frontend y tests unitarios (JSON válido e inválido).

- **Slice 3 — Base de datos, Auth y API REST:** Migración Prisma en Supabase (`Usuario`, `McpToken`, `Curso`, `ParteCurso`, `Progreso`), `GET /courses`, `POST /courses`, `POST /progress`, límites y seguridad.
- **Slice 4 — Servidor MCP:** Exponer `get_course_schema` y `create_course` reutilizando el validador Zod del Slice 1, con flujo de autocorrección (`isError: true`) y conexión a Gemini/Antigravity.

### Trade-offs conscientes

- **`JSONB` + Zod vs. 4 tablas separadas por tipo de tarjeta:** Elegimos `JSONB` validado estrictamente con Zod para poder agregar nuevos tipos de ejercicios sin migraciones SQL cada vez, aceptando que no habrá foreign keys dentro del JSON.
- **Validación ligera de Mermaid en servidor vs. `jsdom`/Puppeteer:** Validamos reglas estructurales y de seguridad en backend y usamos _Error Boundary_ en cliente para mantener el servidor rápido y económico en Vercel, aceptando que algún error raro de sintaxis Mermaid solo se detecte al renderizar en pantalla.
