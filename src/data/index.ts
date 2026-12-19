import raw from './questions.json';
import { OBJECTIVES, objectiveByFile, type BlockId } from './catalog';

interface RawQuestion {
  cod: string;
  q: string;
  opts: string[];
  answer: number;
  norma: string;
  ref: string;
  f: string;
}

export interface Question {
  id: string;
  cod: string;
  q: string;
  opts: [string, string, string, string];
  answer: number; // índice 0..3 (A..D)
  norma: string;
  ref: string;
  file: string;
  block: BlockId;
  code: string;
  title: string;
  bankIndex: number; // posición original dentro de su fichero
}

function build(): Question[] {
  const out: Question[] = [];
  const counters: Record<string, number> = {};
  for (const r of raw as RawQuestion[]) {
    const meta = objectiveByFile(r.f);
    if (!meta) continue;
    const idx = counters[r.f] ?? 0;
    counters[r.f] = idx + 1;
    out.push({
      id: `${r.f}#${r.cod}`,
      cod: r.cod,
      q: r.q,
      opts: [r.opts[0], r.opts[1], r.opts[2], r.opts[3]],
      answer: r.answer,
      norma: r.norma,
      ref: r.ref,
      file: r.f,
      block: meta.block,
      code: meta.code,
      title: meta.title,
      bankIndex: idx,
    });
  }
  return out;
}

export const QUESTIONS: Question[] = build();

export const BY_FILE: Record<string, Question[]> = (() => {
  const map: Record<string, Question[]> = {};
  for (const o of OBJECTIVES) map[o.file] = [];
  for (const q of QUESTIONS) {
    if (!map[q.file]) map[q.file] = [];
    map[q.file].push(q);
  }
  return map;
})();

export function availableOf(file: string): number {
  return BY_FILE[file]?.length ?? 0;
}

export const BANK_COUNT = QUESTIONS.length;

export const BANK_UPDATED = 'marzo 2026';
