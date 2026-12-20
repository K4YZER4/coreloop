import { z } from "zod";

export const MAX_COURSE_PAYLOAD_BYTES = 200 * 1024; // 200 KB
export const MAX_COURSE_PARTS = 30;
export const MAX_BUG_CODE_LINES = 25;

const UNSAFE_CONTENT_PATTERN =
  /(javascript\s*:|data\s*:\s*text\/html|<\s*script\b|on(?:error|load|click|mouseover)\s*=)/i;

const MERMAID_HEADER_PATTERN =
  /^\s*(flowchart\s+(TD|TB|LR)|graph\s+(TD|TB|LR)|sequenceDiagram|stateDiagram(?:-v2)?|erDiagram|classDiagram)\b/;

function safeTextSchema(maxLength: number, minLength = 1) {
  return z
    .string()
    .trim()
    .min(minLength)
    .max(maxLength)
    .refine((value) => !UNSAFE_CONTENT_PATTERN.test(value), {
      message:
        "Contenido rechazado por patrón potencialmente inseguro (XSS/script).",
    });
}

export const estadoProgresoSchema = z.enum([
  "PENDIENTE",
  "SALTADO",
  "COMPLETADO",
]);

export const tipoParteSchema = z.enum([
  "LECTURA",
  "OPCION_MULTIPLE",
  "CAZA_BUG",
  "ORDENAR_PASOS",
  "COMPLETAR_HUECO",
  "EMPAREJAR",
  "VERDADERO_FALSO",
]);

export const codeSnippetSchema = z.object({
  language: z.string().trim().min(1).max(30),
  code: z.string().trim().min(1).max(4000),
});

export const comparisonTableSchema = z
  .object({
    headers: z.array(safeTextSchema(80)).min(2).max(5),
    rows: z
      .array(z.array(safeTextSchema(200)).min(2).max(5))
      .min(1)
      .max(10),
  })
  .superRefine((table, ctx) => {
    table.rows.forEach((row, rowIndex) => {
      if (row.length !== table.headers.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["rows", rowIndex],
          message: `La fila ${rowIndex} tiene ${row.length} columnas, pero headers tiene ${table.headers.length}.`,
        });
      }
    });
  });

export const lecturaPayloadSchema = z.object({
  title: safeTextSchema(120),
  markdown: safeTextSchema(4000),
  mermaidDiagram: z
    .string()
    .trim()
    .min(1)
    .max(3000)
    .refine((value) => !UNSAFE_CONTENT_PATTERN.test(value), {
      message:
        "El diagrama Mermaid contiene contenido potencialmente inseguro.",
    })
    .refine((value) => MERMAID_HEADER_PATTERN.test(value), {
      message:
        "El diagrama Mermaid debe iniciar con un encabezado válido (ej. flowchart TD, sequenceDiagram).",
    })
    .nullable()
    .optional(),
  codeSnippet: codeSnippetSchema.nullable().optional(),
  table: comparisonTableSchema.nullable().optional(),
  keyTakeaway: safeTextSchema(300).nullable().optional(),
});

const selectableOptionSchema = z.object({
  text: safeTextSchema(300),
  isCorrect: z.boolean(),
  feedback: safeTextSchema(400).optional(),
});

function singleCorrectOptionsSchema(min: number, max: number) {
  return z
    .array(selectableOptionSchema)
    .min(min)
    .max(max)
    .superRefine((options, ctx) => {
      const correctCount = options.filter((o) => o.isCorrect).length;
      if (correctCount !== 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Debe haber exactamente 1 opción con isCorrect: true (recibidas: ${correctCount}).`,
        });
      }
    });
}

export const opcionMultiplePayloadSchema = z.object({
  question: safeTextSchema(500),
  options: singleCorrectOptionsSchema(2, 4),
  explanation: safeTextSchema(1000),
});

export const cazaBugPayloadSchema = z
  .object({
    prompt: safeTextSchema(300),
    language: z.string().trim().min(1).max(30),
    code: z.string().trim().min(1).max(4000),
    bugLine: z.number().int().min(1),
    wrongFeedback: safeTextSchema(400).optional(),
    explanation: safeTextSchema(1000),
  })
  .superRefine((data, ctx) => {
    const lines = data.code.split(/\r?\n/);
    if (lines.length > MAX_BUG_CODE_LINES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["code"],
        message: `El código de CAZA_BUG no puede exceder ${MAX_BUG_CODE_LINES} líneas (recibidas: ${lines.length}).`,
      });
    }
    if (data.bugLine > lines.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bugLine"],
        message: `bugLine (${data.bugLine}) excede el total de líneas del código (${lines.length}).`,
      });
    }
  });

export const ordenarPasosPayloadSchema = z
  .object({
    prompt: safeTextSchema(300),
    correctOrder: z.array(safeTextSchema(200)).min(3).max(6),
    wrongFeedback: safeTextSchema(400).optional(),
    explanation: safeTextSchema(1000),
  })
  .superRefine((data, ctx) => {
    const normalized = data.correctOrder.map((s) => s.toLowerCase());
    if (new Set(normalized).size !== normalized.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctOrder"],
        message: "Todos los pasos en correctOrder deben ser únicos.",
      });
    }
  });

export const completarHuecoPayloadSchema = z
  .object({
    prompt: safeTextSchema(300),
    template: safeTextSchema(1000),
    options: singleCorrectOptionsSchema(2, 5),
    explanation: safeTextSchema(1000),
  })
  .superRefine((data, ctx) => {
    const matches = data.template.match(/___/g) ?? [];
    if (matches.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["template"],
        message: `template debe contener exactamente un marcador "___" (encontrados: ${matches.length}).`,
      });
    }
  });

export const emparejarPayloadSchema = z
  .object({
    prompt: safeTextSchema(300),
    pairs: z
      .array(
        z.object({
          left: safeTextSchema(120),
          right: safeTextSchema(200),
        }),
      )
      .min(3)
      .max(5),
    wrongFeedback: safeTextSchema(400).optional(),
    explanation: safeTextSchema(1000),
  })
  .superRefine((data, ctx) => {
    const lefts = data.pairs.map((p) => p.left.toLowerCase());
    const rights = data.pairs.map((p) => p.right.toLowerCase());
    if (new Set(lefts).size !== lefts.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pairs"],
        message: "No puede haber valores repetidos en la columna left.",
      });
    }
    if (new Set(rights).size !== rights.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pairs"],
        message: "No puede haber valores repetidos en la columna right.",
      });
    }
  });

export const verdaderoFalsoPayloadSchema = z.object({
  statement: safeTextSchema(400),
  isTrue: z.boolean(),
  wrongFeedback: safeTextSchema(400).optional(),
  explanation: safeTextSchema(1000),
});

export const parteCursoSchema = z.discriminatedUnion("tipo", [
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("LECTURA"),
    payload: lecturaPayloadSchema,
  }),
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("OPCION_MULTIPLE"),
    payload: opcionMultiplePayloadSchema,
  }),
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("CAZA_BUG"),
    payload: cazaBugPayloadSchema,
  }),
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("ORDENAR_PASOS"),
    payload: ordenarPasosPayloadSchema,
  }),
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("COMPLETAR_HUECO"),
    payload: completarHuecoPayloadSchema,
  }),
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("EMPAREJAR"),
    payload: emparejarPayloadSchema,
  }),
  z.object({
    orden: z.number().int().min(1),
    tipo: z.literal("VERDADERO_FALSO"),
    payload: verdaderoFalsoPayloadSchema,
  }),
]);

export const courseInputSchema = z
  .object({
    nombre: safeTextSchema(120),
    descripcion: safeTextSchema(500),
    tiempoTotalMin: z.number().int().min(1).max(300),
    partes: z.array(parteCursoSchema).min(1).max(MAX_COURSE_PARTS),
  })
  .superRefine((course, ctx) => {
    // 1. Verificar que `orden` sea estrictamente consecutivo 1..N (sin duplicados ni saltos)
    const sorted = [...course.partes].sort((a, b) => a.orden - b.orden);
    for (let i = 0; i < sorted.length; i++) {
      const expectedOrder = i + 1;
      if (sorted[i].orden !== expectedOrder) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["partes"],
          message: `Los valores de orden deben ser estrictamente consecutivos de 1 a ${sorted.length} (se esperaba ${expectedOrder} y llegó ${sorted[i].orden}).`,
        });
        break;
      }
    }

    // 2. Regla pedagógica: la primera parte (orden: 1) debe ser LECTURA
    if (sorted[0] && sorted[0].tipo !== "LECTURA") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["partes"],
        message:
          "Regla pedagógica: el curso debe comenzar con una tarjeta de LECTURA (orden: 1) antes de evaluar.",
      });
    }
  });

export const COURSE_PEDAGOGY_PROMPT = `Reglas pedagógicas obligatorias para diseñar cursos profundos en CoreLoop:
1. UN SOLO TEMA A FONDO por curso/lección: jamás mezcles 3 o 4 temas desconectados en 10 tarjetas. Profundiza en un tema concreto (ej. "Load Balancers L4 vs L7" o "Concurrencia en PostgreSQL").
2. Arco pedagógico obligatorio (Enseña SIEMPRE antes de preguntar):
   - Tarjeta(s) de LECTURA 1 — El Dolor Real: historia concreta en producción donde el sistema falla sin esta técnica.
   - Tarjeta(s) de LECTURA 2 — La Mecánica por Debajo: cómo funciona técnicamente paso a paso (con diagrama Mermaid vertical flowchart TD/sequenceDiagram, código real o tabla comparativa).
   - Tarjeta(s) de LECTURA 3 — Trade-offs y Trampas Clásicas: cuándo SÍ, cuándo NO y el error típico que rompe producción.
   - Mantén cada tarjeta de LECTURA cómoda para móvil (2–3 párrafos cortos); si requiere profundidad, divídela en 2–3 LECTURAs progresivas e incluye \`keyTakeaway\` (la Regla de Oro en 1 frase).
3. Intercala práctica variada sobre ESE mismo tema: tras 1–2 tarjetas de LECTURA, incluye 1–2 ejercicios (OPCION_MULTIPLE, CAZA_BUG, ORDENAR_PASOS, COMPLETAR_HUECO, EMPAREJAR, VERDADERO_FALSO) evaluando ÚNICAMENTE lo ya enseñado.
4. Feedback real al fallar y al acertar:
   - En OPCION_MULTIPLE y COMPLETAR_HUECO, incluye \`feedback\` en CADA opción explicando por qué esa opción específica está mal o bien.
   - En CAZA_BUG, ORDENAR_PASOS, EMPAREJAR y VERDADERO_FALSO, incluye \`wrongFeedback\` (pista útil sin regalar la respuesta) y una \`explanation\` detallada (en EMPAREJAR, explica el porqué de CADA par).
5. Respeta estrictamente el contrato Zod: orden consecutivo 1..N, exactamente 1 opción con isCorrect: true, máximo 30 partes y sin HTML crudo en markdown ni mermaidDiagram.`;

export type EstadoProgreso = z.infer<typeof estadoProgresoSchema>;
export type TipoParte = z.infer<typeof tipoParteSchema>;
export type ParteCurso = z.infer<typeof parteCursoSchema>;
export type CourseInput = z.infer<typeof courseInputSchema>;

export interface ValidationIssue {
  path: string;
  message: string;
}

export type CourseValidationResult =
  | { ok: true; data: CourseInput }
  | { ok: false; errors: ValidationIssue[]; llmFeedback: string };

export function validateCourseInput(input: unknown): CourseValidationResult {
  let serializedBytes = 0;
  try {
    serializedBytes = new TextEncoder().encode(
      JSON.stringify(input ?? null),
    ).byteLength;
  } catch {
    return {
      ok: false,
      errors: [
        { path: "$", message: "El payload no es serializable a JSON válido." },
      ],
      llmFeedback: "Error: el payload enviado no es JSON válido.",
    };
  }

  if (serializedBytes > MAX_COURSE_PAYLOAD_BYTES) {
    const message = `El payload excede el tamaño máximo permitido de ${MAX_COURSE_PAYLOAD_BYTES} bytes (recibido: ${serializedBytes} bytes).`;
    return {
      ok: false,
      errors: [{ path: "$", message }],
      llmFeedback: `Corrige el tamaño del curso: ${message}`,
    };
  }

  const parsed = courseInputSchema.safeParse(input);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const errors: ValidationIssue[] = parsed.error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.join(".") : "$",
    message: issue.message,
  }));

  const llmFeedback = [
    "El curso no pasó la validación del contrato CoreLoop. Corrige los siguientes errores y vuelve a enviar:",
    ...errors.map((e) => `- ${e.path}: ${e.message}`),
  ].join("\n");

  return { ok: false, errors, llmFeedback };
}
