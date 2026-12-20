import sampleCourse from './fixtures/sample-course.json';
import {
  COURSE_PEDAGOGY_PROMPT,
  MAX_COURSE_PARTS,
  validateCourseInput,
  type CourseInput,
} from './course-schema';

function cloneSample(): CourseInput {
  return structuredClone(sampleCourse) as CourseInput;
}

describe('CoreLoop Slice 1 — validateCourseInput (7 tipos + 10 casos negativos)', () => {
  it('exporta el pre-prompt pedagógico maestro para MCP y fallback', () => {
    expect(COURSE_PEDAGOGY_PROMPT).toContain('Enseña SIEMPRE antes de preguntar');
  });

  it('acepta un curso válido con los 7 tipos de tarjetas intercalados con LECTURA', () => {
    const result = validateCourseInput(cloneSample());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.partes).toHaveLength(10);
    }
  });

  it('1. rechaza un payload que excede 200 KB antes de parsear con Zod', () => {
    const course = cloneSample();
    const first = course.partes[0];
    if (first.tipo === 'LECTURA') {
      first.payload.markdown = 'A'.repeat(210 * 1024);
    }
    const result = validateCourseInput(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0].message).toContain('tamaño máximo');
    }
  });

  it('2. rechaza partes vacío ([]) o más de 30 partes', () => {
    const empty = cloneSample();
    empty.partes = [];
    expect(validateCourseInput(empty).ok).toBe(false);

    const tooMany = cloneSample();
    tooMany.partes = Array.from({ length: MAX_COURSE_PARTS + 1 }, (_, i) => ({
      orden: i + 1,
      tipo: 'LECTURA' as const,
      payload: { title: `T${i + 1}`, markdown: 'Contenido válido.' },
    }));
    expect(validateCourseInput(tooMany).ok).toBe(false);
  });

  it('3. rechaza orden duplicado o no consecutivo (ej. [1, 3])', () => {
    const dup = cloneSample();
    dup.partes[1].orden = 1;
    expect(validateCourseInput(dup).ok).toBe(false);

    const gap = cloneSample();
    gap.partes = [gap.partes[0], { ...gap.partes[1], orden: 3 }];
    const result = validateCourseInput(gap);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some((e) => e.message.includes('estrictamente consecutivos')),
      ).toBe(true);
    }
  });

  it('4. rechaza un curso que NO empieza con LECTURA (regla pedagógica)', () => {
    const course = cloneSample();
    course.partes = [
      {
        orden: 1,
        tipo: 'VERDADERO_FALSO',
        payload: {
          statement: 'Pregunta sin lectura previa.',
          isTrue: false,
          explanation: 'Debe fallar.',
        },
      },
    ];
    const result = validateCourseInput(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(
        result.errors.some((e) => e.message.includes('Regla pedagógica')),
      ).toBe(true);
    }
  });

  it('5. rechaza OPCION_MULTIPLE y COMPLETAR_HUECO si no tienen exactamente 1 isCorrect: true', () => {
    const zeroCorrect = cloneSample();
    const mc = zeroCorrect.partes.find((p) => p.tipo === 'OPCION_MULTIPLE');
    if (mc && mc.tipo === 'OPCION_MULTIPLE') {
      mc.payload.options = mc.payload.options.map((o) => ({
        ...o,
        isCorrect: false,
      }));
    }
    expect(validateCourseInput(zeroCorrect).ok).toBe(false);

    const twoCorrect = cloneSample();
    const fill = twoCorrect.partes.find((p) => p.tipo === 'COMPLETAR_HUECO');
    if (fill && fill.tipo === 'COMPLETAR_HUECO') {
      fill.payload.options = fill.payload.options.map((o) => ({
        ...o,
        isCorrect: true,
      }));
    }
    expect(validateCourseInput(twoCorrect).ok).toBe(false);
  });

  it('6. rechaza CAZA_BUG con bugLine fuera del total de líneas del código', () => {
    const course = cloneSample();
    const bugCard = course.partes.find((p) => p.tipo === 'CAZA_BUG');
    if (bugCard && bugCard.tipo === 'CAZA_BUG') {
      bugCard.payload.bugLine = 99;
    }
    const result = validateCourseInput(course);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path.endsWith('bugLine'))).toBe(true);
    }
  });

  it('7. rechaza COMPLETAR_HUECO si template tiene 0 o 2+ marcadores "___"', () => {
    const noBlank = cloneSample();
    const fill1 = noBlank.partes.find((p) => p.tipo === 'COMPLETAR_HUECO');
    if (fill1 && fill1.tipo === 'COMPLETAR_HUECO') {
      fill1.payload.template = 'SELECT id FROM "Route" WHERE id = $1;';
    }
    expect(validateCourseInput(noBlank).ok).toBe(false);

    const twoBlanks = cloneSample();
    const fill2 = twoBlanks.partes.find((p) => p.tipo === 'COMPLETAR_HUECO');
    if (fill2 && fill2.tipo === 'COMPLETAR_HUECO') {
      fill2.payload.template = 'SELECT ___ FROM "Route" WHERE id = $1 ___;';
    }
    expect(validateCourseInput(twoBlanks).ok).toBe(false);
  });

  it('8. rechaza EMPAREJAR con menos de 3 pares o valores duplicados en una columna', () => {
    const tooFew = cloneSample();
    const match1 = tooFew.partes.find((p) => p.tipo === 'EMPAREJAR');
    if (match1 && match1.tipo === 'EMPAREJAR') {
      match1.payload.pairs = match1.payload.pairs.slice(0, 2);
    }
    expect(validateCourseInput(tooFew).ok).toBe(false);

    const dupLeft = cloneSample();
    const match2 = dupLeft.partes.find((p) => p.tipo === 'EMPAREJAR');
    if (match2 && match2.tipo === 'EMPAREJAR') {
      match2.payload.pairs[1].left = match2.payload.pairs[0].left;
    }
    expect(validateCourseInput(dupLeft).ok).toBe(false);
  });

  it('9. rechaza LECTURA con tabla donde una fila tiene columnas distintas a headers', () => {
    const course = cloneSample();
    const lecture = course.partes.find(
      (p) => p.tipo === 'LECTURA' && p.payload.table,
    );
    expect(lecture).toBeDefined();
    if (lecture && lecture.tipo === 'LECTURA' && lecture.payload.table) {
      lecture.payload.table.rows[0] = ['Solo una columna'];
    }
    expect(validateCourseInput(course).ok).toBe(false);
  });

  it('10. rechaza patrones XSS y diagramas Mermaid sin encabezado válido', () => {
    const xssMarkdown = cloneSample();
    const l1 = xssMarkdown.partes[0];
    if (l1.tipo === 'LECTURA') {
      l1.payload.markdown = 'Ver [link](javascript:alert(1))';
    }
    expect(validateCourseInput(xssMarkdown).ok).toBe(false);

    const xssMermaid = cloneSample();
    const l2 = xssMermaid.partes[0];
    if (l2.tipo === 'LECTURA') {
      l2.payload.mermaidDiagram = 'flowchart TD\n  A["<script>alert(1)</script>"]';
    }
    expect(validateCourseInput(xssMermaid).ok).toBe(false);

    const badMermaid = cloneSample();
    const l3 = badMermaid.partes[0];
    if (l3.tipo === 'LECTURA') {
      l3.payload.mermaidDiagram = 'esto no es un diagrama mermaid';
    }
    expect(validateCourseInput(badMermaid).ok).toBe(false);
  });

  it('permite código educativo sobre XSS (<script>/onerror=) dentro de codeSnippet y CAZA_BUG', () => {
    const course = cloneSample();
    const lecture = course.partes[0];
    if (lecture.tipo === 'LECTURA') {
      lecture.payload.codeSnippet = {
        language: 'html',
        code: '<img src="x" onerror="alert(1)" />\n<script>alert(1)</script>',
      };
    }
    const bugCard = course.partes.find((p) => p.tipo === 'CAZA_BUG');
    if (bugCard && bugCard.tipo === 'CAZA_BUG') {
      bugCard.payload.code =
        'const html = `<div>${userInput}</div>`;\n// Payload hostil: <script>alert(1)</script>';
      bugCard.payload.bugLine = 1;
    }
    expect(validateCourseInput(course).ok).toBe(true);
  });
});
