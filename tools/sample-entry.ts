// Genera exámenes de muestra en ./muestras y comprueba la lógica (se ejecuta con `npm run sample`).
import fs from 'node:fs';
import path from 'node:path';
import {
  buildExam,
  dateStamp,
  defaultSectionCounts,
  fileSlug,
  planOfficial,
  type BuiltExam,
  type ExamConfig,
} from '../src/lib/exam';
import { buildStudentPdf, buildTeacherPdf } from '../src/lib/pdf';
import { QUESTIONS } from '../src/data';

const outDir = path.resolve(process.cwd(), 'muestras');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`FALLO: ${msg}`);
}

const bankById = new Map(QUESTIONS.map((q) => [q.id, q]));

interface Case {
  name: string;
  cfg: ExamConfig;
  expectTotal: number;
  expectReserve: number;
}

const cases: Case[] = [
  {
    name: 'inicial-mercancias',
    cfg: { cap: 'mercancias', kind: 'inicial', mode: 'oficial', shuffleQuestions: true, shuffleAnswers: true, specificPlacement: 'mixed', sectionCounts: {} },
    expectTotal: 100,
    expectReserve: 3,
  },
  {
    name: 'inicial-viajeros',
    cfg: { cap: 'viajeros', kind: 'inicial', mode: 'oficial', shuffleQuestions: true, shuffleAnswers: true, specificPlacement: 'mixed', sectionCounts: {} },
    expectTotal: 100,
    expectReserve: 3,
  },
  {
    name: 'ampliacion-mercancias',
    cfg: { cap: 'mercancias', kind: 'ampliacion', mode: 'oficial', shuffleQuestions: true, shuffleAnswers: true, specificPlacement: 'mixed', sectionCounts: {} },
    expectTotal: 25,
    expectReserve: 1,
  },
  {
    name: 'ampliacion-viajeros',
    cfg: { cap: 'viajeros', kind: 'ampliacion', mode: 'oficial', shuffleQuestions: true, shuffleAnswers: true, specificPlacement: 'mixed', sectionCounts: {} },
    expectTotal: 25,
    expectReserve: 1,
  },
  {
    name: 'secciones-viajeros',
    cfg: {
      cap: 'viajeros',
      kind: 'inicial',
      mode: 'secciones',
      shuffleQuestions: false,
      shuffleAnswers: false,
      specificPlacement: 'mixed',
      sectionCounts: defaultSectionCounts('viajeros', 'inicial'),
    },
    expectTotal: 100,
    expectReserve: 0,
  },
  {
    name: 'secciones-modulo-adr',
    cfg: {
      cap: 'mercancias',
      kind: 'inicial',
      mode: 'secciones',
      shuffleQuestions: true,
      shuffleAnswers: true,
      specificPlacement: 'mixed',
      sectionCounts: { 'Sección 4/M1.txt': 20, 'Sección 4/M6.txt': 10 },
    },
    expectTotal: 30,
    expectReserve: 0,
  },
];

function checkExam(exam: BuiltExam, c: Case): void {
  const { cfg } = c;
  assert(exam.total === c.expectTotal, `${c.name}: total ${exam.total} != ${c.expectTotal}`);
  assert(exam.reserve.length === c.expectReserve, `${c.name}: reserva ${exam.reserve.length} != ${c.expectReserve}`);

  const all = [...exam.questions, ...exam.reserve];
  const ids = new Set(all.map((q) => q.id));
  assert(ids.size === all.length, `${c.name}: ids repetidos`);

  // numeración correlativa
  all.forEach((q, i) => assert(q.num === i + 1, `${c.name}: numeración incorrecta en ${q.num}`));

  for (const eq of all) {
    const orig = bankById.get(eq.id);
    assert(orig, `${c.name}: pregunta desconocida ${eq.id}`);
    assert(eq.opts.length === 4, `${c.name}: ${eq.id} no tiene 4 opciones`);
    assert(new Set(eq.opts).size === 4, `${c.name}: ${eq.id} tiene opciones repetidas`);
    assert(eq.answer >= 0 && eq.answer <= 3, `${c.name}: ${eq.id} respuesta fuera de rango`);
    // la respuesta marcada como correcta es exactamente la correcta original
    assert(eq.opts[eq.answer] === orig.opts[orig.answer], `${c.name}: ${eq.id} respuesta correcta mal ajustada tras mezclar`);
    // el conjunto de opciones es el mismo
    const sortedA = [...eq.opts].sort().join('|');
    const sortedB = [...orig.opts].sort().join('|');
    assert(sortedA === sortedB, `${c.name}: ${eq.id} opciones alteradas`);
    // ámbito correcto
    if (cfg.mode === 'oficial') {
      assert(eq.block === 's1' || eq.block === (cfg.cap === 'mercancias' ? 's2' : 's3'), `${c.name}: ${eq.id} es de un bloque no permitido (${eq.block})`);
    }
    if (!cfg.shuffleAnswers) {
      assert(eq.answer === orig.answer, `${c.name}: ${eq.id} no debía mezclar respuestas`);
    }
  }

  // sin mezclar: orden por banco dentro de cada fichero
  if (!cfg.shuffleQuestions) {
    for (let i = 1; i < exam.questions.length; i++) {
      const a = exam.questions[i - 1];
      const b = exam.questions[i];
      if (a.file === b.file) {
        const ia = bankById.get(a.id)!.bankIndex;
        const ib = bankById.get(b.id)!.bankIndex;
        assert(ia < ib, `${c.name}: orden de banco roto en ${a.file}`);
      }
    }
  }

  if (cfg.mode === 'oficial') {
    const plan = planOfficial(cfg.cap, cfg.kind);
    const common = exam.questions.filter((q) => q.block === 's1').length;
    const specific = exam.questions.filter((q) => q.block !== 's1').length;
    if (cfg.kind === 'inicial') {
      assert(common === 75, `${c.name}: comunes ${common} != 75`);
      assert(specific === 25, `${c.name}: específicas ${specific} != 25`);
    } else {
      assert(common === 0, `${c.name}: ampliación no debe tener comunes`);
      assert(specific === 25, `${c.name}: específicas ${specific} != 25`);
    }
    // al menos una pregunta por objetivo del reparto
    for (const g of plan.groups) {
      assert(g.count >= 1, `${c.name}: objetivo ${g.code} sin preguntas`);
    }
    // suma del reparto = total
    assert(plan.groups.reduce((s, g) => s + g.count, 0) === exam.total, `${c.name}: reparto no cuadra`);
  }
}

function writeCase(exam: BuiltExam, name: string, seed: number): void {
  const student = buildStudentPdf(exam);
  const teacher = buildTeacherPdf(exam);
  const slug = `${name}-${dateStamp(exam.generatedAt)}`;
  const fStudent = path.join(outDir, `${slug}-Alumno.pdf`);
  const fTeacher = path.join(outDir, `${slug}-Profesor-Solucionario.pdf`);
  fs.writeFileSync(fStudent, student.bytes);
  fs.writeFileSync(fTeacher, teacher.bytes);
  // la cabecera PDF debe ser válida
  assert(Buffer.from(student.bytes.subarray(0, 5)).toString() === '%PDF-', `${name}: PDF alumno inválido`);
  assert(Buffer.from(teacher.bytes.subarray(0, 5)).toString() === '%PDF-', `${name}: PDF profesor inválido`);
  console.log(
    `${name.padEnd(24)} alumno: ${student.pages} pág. (${(student.bytes.length / 1024).toFixed(0)} KB) · profesor: ${teacher.pages} pág. (${(teacher.bytes.length / 1024).toFixed(0)} KB) · semilla ${seed} · ${fileSlug(exam)}`,
  );
}

cases.forEach((c, i) => {
  const seed = 1000 + i * 37;
  const exam = buildExam(c.cfg, makeRng(seed));
  checkExam(exam, c);
  writeCase(exam, c.name, seed);
});

// Comprobación extra: el mismo banco produce preguntas distintas con semillas distintas
const a = buildExam(cases[0].cfg, makeRng(1));
const b = buildExam(cases[0].cfg, makeRng(2));
const same = a.questions.filter((q, i) => q.id === b.questions[i].id).length;
assert(same < 10, `las semillas distintas deberían cambiar el examen (coinciden ${same})`);

// Nombres de fichero esperados en modo oficial
const ac = { ...cases[0] };
const ex = buildExam(ac.cfg, makeRng(5));
assert(fileSlug(ex) === 'CAP-inicial-Mercancias', `slug inesperado: ${fileSlug(ex)}`);

console.log('\nOK: todos los exámenes de muestra se generaron y pasaron las comprobaciones.');
console.log(`Carpeta: ${outDir}`);
