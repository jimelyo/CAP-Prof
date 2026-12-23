import { BY_FILE, availableOf, type Question } from '../data';
import {
  BLOCKS,
  CAP_INFO,
  KIND_INFO,
  OBJECTIVES,
  blockById,
  objectivesOfBlock,
  type BlockId,
  type CapType,
  type ExamKind,
  type SelectionMode,
} from '../data/catalog';

export interface ExamConfig {
  cap: CapType;
  kind: ExamKind;
  mode: SelectionMode;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  /** Solo en CAP inicial oficial: las 25 específicas van mezcladas en las 100 o al principio */
  specificPlacement: 'mixed' | 'first';
  /** Solo en modo "secciones": fichero -> nº de preguntas */
  sectionCounts: Record<string, number>;
}

export interface ExamQuestion {
  id: string;
  cod: string;
  num: number;
  q: string;
  opts: string[];
  answer: number; // índice correcto en opts (ya mezclado si procede)
  originalAnswer: number;
  norma: string;
  ref: string;
  file: string;
  block: BlockId;
  code: string;
  title: string;
  isReserve: boolean;
}

export interface PlanGroup {
  file: string;
  block: BlockId;
  code: string;
  title: string;
  count: number;
  available: number;
}

export interface ExamPlan {
  groups: PlanGroup[];
  reserveCount: number;
  total: number;
}

export interface BlockSummary {
  id: BlockId;
  section: string;
  label: string;
  count: number;
}

export interface BuiltExam {
  config: ExamConfig;
  capName: string;
  vehicle: string;
  kindName: string;
  isOfficial: boolean;
  title: string;
  subtitle: string;
  durationText: string; // '' en modo secciones
  passText: string;
  total: number;
  reserve: ExamQuestion[];
  questions: ExamQuestion[];
  blocks: BlockSummary[];
  generatedAt: Date;
}

export function specificBlockOf(cap: CapType): BlockId {
  return CAP_INFO[cap].specificBlock;
}

/** Reparte `total` preguntas entre ficheros: mínimo 1 por objetivo y el resto proporcional al banco. */
export function allocateCounts(total: number, files: string[]): Record<string, number> {
  const res: Record<string, number> = {};
  for (const f of files) res[f] = 0;
  if (files.length === 0 || total <= 0) return res;

  const avail = (f: string) => availableOf(f);
  const poolTotal = files.reduce((s, f) => s + avail(f), 0);
  const wanted = Math.min(total, poolTotal);
  if (wanted <= 0) return res;

  if (wanted <= files.length) {
    [...files]
      .sort((a, b) => avail(b) - avail(a))
      .slice(0, wanted)
      .forEach((f) => (res[f] = 1));
    return res;
  }

  for (const f of files) res[f] = 1; // al menos una pregunta por objetivo
  let remaining = wanted - files.length;
  let guard = 0;
  while (remaining > 0 && guard++ < 1000) {
    let active = files.filter((f) => res[f] < avail(f));
    if (active.length === 0) break;
    const wSum = active.reduce((s, f) => s + avail(f), 0);
    const shares = active.map((f) => ({ file: f, exact: (remaining * avail(f)) / wSum }));
    let given = 0;
    for (const sh of shares) {
      const room = avail(sh.file) - res[sh.file];
      const add = Math.min(room, Math.floor(sh.exact));
      res[sh.file] += add;
      given += add;
    }
    remaining -= given;
    if (remaining <= 0) break;
    const order = shares
      .map((sh, i) => ({ file: sh.file, rem: sh.exact - Math.floor(sh.exact), i }))
      .sort((a, b) => b.rem - a.rem || a.i - b.i);
    for (const o of order) {
      if (remaining <= 0) break;
      if (res[o.file] < avail(o.file)) {
        res[o.file]++;
        remaining--;
      }
    }
    if (given === 0) {
      // sin margen para repartos proporcionales: rellenar de uno en uno
      for (const f of active) {
        if (remaining <= 0) break;
        if (res[f] < avail(f)) {
          res[f]++;
          remaining--;
        }
      }
    }
    active = [];
  }
  return res;
}

function planFromCounts(counts: Record<string, number>, cap?: CapType): ExamPlan {
  const groups: PlanGroup[] = [];
  for (const block of BLOCKS) {
    for (const obj of objectivesOfBlock(block.id)) {
      const c = counts[obj.file] ?? 0;
      const available = availableOf(obj.file);
      if (c > 0) {
        groups.push({
          file: obj.file,
          block: obj.block,
          code: obj.code,
          title: obj.title,
          count: Math.min(c, available),
          available,
        });
      }
    }
  }
  // Orden: en oficial, común (sección 1) y luego la específica del CAP
  if (cap) {
    groups.sort((a, b) => {
      const order = (g: PlanGroup) => (g.block === 's1' ? 0 : 1);
      return order(a) - order(b);
    });
  }
  return { groups, reserveCount: 0, total: groups.reduce((s, g) => s + g.count, 0) };
}

/** Reparto oficial: inicial = 75 comunes + 25 específicas (+3 reserva); ampliación = 25 específicas (+1 reserva). */
export function planOfficial(cap: CapType, kind: ExamKind): ExamPlan {
  const commonFiles = objectivesOfBlock('s1').map((o) => o.file);
  const specBlock = specificBlockOf(cap);
  const specFiles = objectivesOfBlock(specBlock).map((o) => o.file);
  const counts: Record<string, number> = {};
  let reserveCount: number;

  if (kind === 'inicial') {
    Object.assign(counts, allocateCounts(75, commonFiles));
    Object.assign(counts, allocateCounts(25, specFiles));
    reserveCount = KIND_INFO.inicial.reserve; // 3
  } else {
    Object.assign(counts, allocateCounts(25, specFiles));
    reserveCount = KIND_INFO.ampliacion.reserve; // 1
  }
  const plan = planFromCounts(counts, cap);
  plan.reserveCount = reserveCount;
  return plan;
}

export function planSections(sectionCounts: Record<string, number>): ExamPlan {
  return planFromCounts(sectionCounts);
}

export function planFor(config: ExamConfig): ExamPlan {
  return config.mode === 'oficial' ? planOfficial(config.cap, config.kind) : planSections(config.sectionCounts);
}

/** Conteos iniciales del modo "secciones": los del reparto oficial, sin reserva. */
export function defaultSectionCounts(cap: CapType, kind: ExamKind): Record<string, number> {
  const plan = planOfficial(cap, kind);
  const out: Record<string, number> = {};
  for (const g of plan.groups) out[g.file] = g.count;
  return out;
}

/** Ajusta a `target` preguntas un reparto del modo "secciones", manteniendo la proporción entre los objetivos marcados. */
export function scaleSectionCounts(sectionCounts: Record<string, number>, target: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const o of OBJECTIVES) out[o.file] = 0;
  const active = OBJECTIVES.map((o) => o.file).filter((f) => (sectionCounts[f] ?? 0) > 0 && availableOf(f) > 0);
  if (active.length === 0 || target <= 0) return out;

  const maxTotal = active.reduce((s, f) => s + availableOf(f), 0);
  const wanted = Math.max(active.length, Math.min(Math.floor(target), maxTotal));
  const weight = (f: string) => Math.min(sectionCounts[f] ?? 1, availableOf(f));

  for (const f of active) out[f] = 1;
  let remaining = wanted - active.length;
  let guard = 0;
  while (remaining > 0 && guard++ < 1000) {
    const act = active.filter((f) => out[f] < availableOf(f));
    if (act.length === 0) break;
    const wSum = act.reduce((s, f) => s + weight(f), 0);
    const shares = act.map((f) => ({ f, exact: (remaining * weight(f)) / wSum }));
    let given = 0;
    for (const sh of shares) {
      const add = Math.min(availableOf(sh.f) - out[sh.f], Math.floor(sh.exact));
      out[sh.f] += add;
      given += add;
    }
    remaining -= given;
    if (remaining <= 0) break;
    const order = shares
      .map((sh, i) => ({ f: sh.f, rem: sh.exact - Math.floor(sh.exact), i }))
      .sort((a, b) => b.rem - a.rem || a.i - b.i);
    for (const o of order) {
      if (remaining <= 0) break;
      if (out[o.f] < availableOf(o.f)) {
        out[o.f]++;
        remaining--;
      }
    }
    if (given === 0 && remaining > 0) {
      for (const f of act) {
        if (remaining <= 0) break;
        if (out[f] < availableOf(f)) {
          out[f]++;
          remaining--;
        }
      }
    }
  }
  return out;
}

export function suggestForBlock(block: BlockId): Record<string, number> {
  const meta = blockById(block);
  const out: Record<string, number> = {};
  for (const o of objectivesOfBlock(block)) {
    out[o.file] = Math.max(1, Math.min(availableOf(o.file), meta.defaultPerObjective));
  }
  return out;
}

export function rngRandom(): number {
  return Math.random();
}

export function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface Picked {
  q: Question;
  opts: string[];
  answer: number;
}

const LETTERS = ['A', 'B', 'C', 'D'];
// «Las respuestas A y B son correctas», «las letras A y C»...
const LETTER_REF = /\b(respuestas?|letras?)\s+([A-D](?:\s*(?:,|y|e)\s*[A-D])*)/gi;

/** Actualiza las letras citadas dentro del texto («respuestas A y B») según la nueva posición. */
export function remapLetterRefs(text: string, oldToNew: Record<string, string>): string {
  return text.replace(LETTER_REF, (_full, word: string, list: string) => {
    const letters = (list.match(/[A-D]/g) ?? []).map((l) => oldToNew[l] ?? l).sort();
    let i = 0;
    const mapped = list.replace(/[A-D]/g, () => letters[i++] ?? '?');
    return `${word} ${mapped}`;
  });
}

function prepareQuestion(q: Question, shuffleAnswers: boolean, rng: () => number): Picked {
  if (!shuffleAnswers) return { q, opts: [...q.opts], answer: q.answer };
  const perm = shuffleInPlace([0, 1, 2, 3], rng);
  // posición nueva -> letra nueva; letra vieja -> letra nueva
  const oldToNew: Record<string, string> = {};
  perm.forEach((oldIdx, newIdx) => {
    oldToNew[LETTERS[oldIdx]] = LETTERS[newIdx];
  });
  const opts = perm.map((i) => remapLetterRefs(q.opts[i], oldToNew));
  const answer = perm.indexOf(q.answer);
  return { q, opts, answer };
}

export function buildExam(config: ExamConfig, rng: () => number = rngRandom): BuiltExam {
  const plan = planFor(config);
  const used = new Set<string>();
  const mainPicked: Picked[] = [];

  for (const g of plan.groups) {
    const pool = (BY_FILE[g.file] ?? []).slice();
    shuffleInPlace(pool, rng);
    let selected = pool.slice(0, Math.max(0, Math.min(g.count, pool.length)));
    if (!config.shuffleQuestions) {
      selected = selected.slice().sort((a, b) => a.bankIndex - b.bankIndex);
    }
    for (const q of selected) {
      used.add(q.id);
      mainPicked.push(prepareQuestion(q, config.shuffleAnswers, rng));
    }
  }

  if (config.shuffleQuestions) shuffleInPlace(mainPicked, rng);

  // CAP inicial oficial: las 25 preguntas específicas al principio del examen
  if (config.mode === 'oficial' && config.kind === 'inicial' && config.specificPlacement === 'first') {
    const specBlock = specificBlockOf(config.cap);
    const specific = mainPicked.filter((p) => p.q.block === specBlock);
    const common = mainPicked.filter((p) => p.q.block !== specBlock);
    mainPicked.splice(0, mainPicked.length, ...specific, ...common);
  }

  // Preguntas de reserva: del mismo ámbito, sin repetir las ya elegidas
  const reservePicked: Picked[] = [];
  const candidateFiles = plan.groups.map((g) => g.file);
  if (plan.reserveCount > 0) {
    const candidates: Question[] = [];
    for (const f of candidateFiles) {
      for (const q of BY_FILE[f] ?? []) if (!used.has(q.id)) candidates.push(q);
    }
    shuffleInPlace(candidates, rng);
    for (const q of candidates.slice(0, plan.reserveCount)) {
      used.add(q.id);
      reservePicked.push(prepareQuestion(q, config.shuffleAnswers, rng));
    }
  }

  const toExamQuestion = (p: Picked, num: number, isReserve: boolean): ExamQuestion => ({
    id: p.q.id,
    cod: p.q.cod,
    num,
    q: p.q.q,
    opts: p.opts,
    answer: p.answer,
    originalAnswer: p.q.answer,
    norma: p.q.norma,
    ref: p.q.ref,
    file: p.q.file,
    block: p.q.block,
    code: p.q.code,
    title: p.q.title,
    isReserve,
  });

  const questions = mainPicked.map((p, i) => toExamQuestion(p, i + 1, false));
  const reserve = reservePicked.map((p, i) => toExamQuestion(p, mainPicked.length + i + 1, true));

  // Resumen por bloque
  const countByBlock = new Map<BlockId, number>();
  for (const p of mainPicked) countByBlock.set(p.q.block, (countByBlock.get(p.q.block) ?? 0) + 1);
  const blocks: BlockSummary[] = BLOCKS.filter((b) => (countByBlock.get(b.id) ?? 0) > 0).map((b) => ({
    id: b.id,
    section: b.section,
    label: b.label,
    count: countByBlock.get(b.id) ?? 0,
  }));

  const capInfo = CAP_INFO[config.cap];
  const kindInfo = KIND_INFO[config.kind];
  const isOfficial = config.mode === 'oficial';

  let title: string;
  let subtitle: string;
  if (isOfficial) {
    if (config.kind === 'inicial') {
      title = `Examen CAP inicial · ${capInfo.name}`;
      subtitle = `${capInfo.vehicle} · Formación obligatoria común y específica de ${capInfo.name.toLowerCase()}`;
    } else {
      title = `Examen CAP ampliación · ${capInfo.name}`;
      subtitle = `${capInfo.vehicle} · Prueba específica de ${capInfo.name.toLowerCase()} (25 preguntas)`;
    }
  } else {
    title = 'Examen CAP por secciones';
    subtitle = 'Prueba de repaso elaborada por el profesor';
  }

  return {
    config,
    capName: capInfo.name,
    vehicle: capInfo.vehicle,
    kindName: kindInfo.name,
    isOfficial,
    title,
    subtitle,
    durationText: isOfficial ? kindInfo.duration : '',
    passText: kindInfo.pass,
    total: questions.length,
    reserve,
    questions,
    blocks,
    generatedAt: new Date(),
  };
}

function mapQuestion(exam: BuiltExam, num: number, fn: (eq: ExamQuestion) => ExamQuestion): BuiltExam {
  const apply = (list: ExamQuestion[]) => list.map((eq) => (eq.num === num ? fn(eq) : eq));
  return { ...exam, questions: apply(exam.questions), reserve: apply(exam.reserve) };
}

/** Mueve una respuesta de sitio en una pregunta y mantiene la respuesta correcta. */
export function moveQuestionOption(exam: BuiltExam, num: number, index: number, dir: -1 | 1): BuiltExam {
  const target = index + dir;
  return mapQuestion(exam, num, (eq) => {
    if (target < 0 || target >= eq.opts.length) return eq;
    const opts = [...eq.opts];
    [opts[index], opts[target]] = [opts[target], opts[index]];
    const oldToNew: Record<string, string> = {};
    for (let i = 0; i < LETTERS.length; i++) oldToNew[LETTERS[i]] = LETTERS[i];
    oldToNew[LETTERS[index]] = LETTERS[target];
    oldToNew[LETTERS[target]] = LETTERS[index];
    for (let i = 0; i < opts.length; i++) opts[i] = remapLetterRefs(opts[i], oldToNew);
    let answer = eq.answer;
    if (answer === index) answer = target;
    else if (answer === target) answer = index;
    return { ...eq, opts, answer };
  });
}

/** Cambia el texto de una respuesta de una pregunta. */
export function setQuestionOptionText(exam: BuiltExam, num: number, index: number, text: string): BuiltExam {
  return mapQuestion(exam, num, (eq) => {
    if (index < 0 || index >= eq.opts.length) return eq;
    const opts = [...eq.opts];
    opts[index] = text;
    return { ...eq, opts };
  });
}

/** Marca cuál de las respuestas es la correcta. */
export function setQuestionCorrect(exam: BuiltExam, num: number, index: number): BuiltExam {
  return mapQuestion(exam, num, (eq) => {
    if (index < 0 || index >= eq.opts.length) return eq;
    return { ...eq, answer: index };
  });
}

export function fileSlug(exam: BuiltExam): string {
  const kind = exam.config.kind === 'inicial' ? 'inicial' : 'ampliacion';
  const cap = exam.config.cap === 'mercancias' ? 'Mercancias' : 'Viajeros';
  const mode = exam.isOfficial ? '' : '-Secciones';
  return `CAP-${kind}-${cap}${mode}`;
}

export function dateStamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function examFileNames(exam: BuiltExam): { student: string; teacher: string } {
  const base = `${fileSlug(exam)}-${dateStamp(exam.generatedAt)}`;
  return {
    student: `${base}-Alumno.pdf`,
    teacher: `${base}-Profesor-Solucionario.pdf`,
  };
}

export const ALL_FILES = OBJECTIVES.map((o) => o.file);
