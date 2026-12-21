import { jsPDF } from 'jspdf';
import logoMark from '../assets/logo-mark.png?inline';
import type { BuiltExam, ExamQuestion } from './exam';

// ---------- Constantes de maquetación (A4, mm) ----------
const PAGE = { w: 210, h: 297 };
const M = { left: 16, right: 16, top: 25, bottom: 20 };
const CW = PAGE.w - M.left - M.right; // 178 mm
const BOTTOM = PAGE.h - M.bottom; // 277 mm
const CONTENT_TOP = 25;

type RGB = [number, number, number];
const NAVY: RGB = [16, 35, 63];
const NAVY_SOFT: RGB = [44, 66, 98];
const AMBER: RGB = [196, 128, 12];
const AMBER_LIGHT: RGB = [244, 196, 110];
const TEXT: RGB = [28, 38, 54];
const GRAY: RGB = [95, 106, 122];
const LINE: RGB = [223, 228, 238];
const PANEL: RGB = [237, 241, 248];

type Role = 'student' | 'teacher';

export interface PdfOutput {
  bytes: Uint8Array;
  pages: number;
  blob: Blob;
}

/** Las fuentes estándar de PDF usan WinAnsi (cp1252): normalizamos los pocos caracteres que no soporta. */
function safe(s: string): string {
  return String(s ?? '')
    .replace(/μ/g, 'µ')
    .replace(/[\u2212\u2010\u2011]/g, '-')
    .replace(/[\u2192\u2794]/g, '->')
    .replace(/[\u2265]/g, '>=')
    .replace(/[\u2264]/g, '<=')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x00-\xFF\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]/g, '?');
}

const LETTERS = ['A', 'B', 'C', 'D'];

function fmtDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function newDoc(): jsPDF {
  return new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
}

function finish(doc: jsPDF): PdfOutput {
  const ab = doc.output('arraybuffer') as ArrayBuffer;
  const bytes = new Uint8Array(ab);
  return { bytes, pages: doc.getNumberOfPages(), blob: new Blob([bytes], { type: 'application/pdf' }) };
}

function roleLabel(role: Role): string {
  return role === 'student' ? 'Cuadernillo del alumno' : 'Solucionario del profesor';
}

/** Logo de CAP Prof en un recuadro blanco dentro de la cabecera azul */
function drawHeaderLogo(doc: jsPDF, y: number): void {
  const size = 12;
  const x = PAGE.w - M.right - size;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x, y, size, size, 2, 2, 'F');
  const w = 9.4;
  const h = w * (904 / 1130);
  doc.addImage(logoMark, 'PNG', x + (size - w) / 2, y + (size - h) / 2, w, h);
}

/** Cabecera de las páginas de continuación */
function drawRunningHeader(doc: jsPDF, exam: BuiltExam, role: Role): void {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text(safe(`CAP Prof  ·  ${exam.title}`), M.left, 13);
  doc.text(roleLabel(role), PAGE.w - M.right, 13, { align: 'right' });
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.line(M.left, 15.5, PAGE.w - M.right, 15.5);
}

function drawFooters(doc: jsPDF, exam: BuiltExam): void {
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(M.left, 283, PAGE.w - M.right, 283);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GRAY);
    doc.text(safe(`CAP Prof  ·  ${exam.title}`), M.left, 287.2);
    doc.text(`Página ${p} de ${total}`, PAGE.w - M.right, 287.2, { align: 'right' });
  }
}

/** Pide página nueva si no queda sitio suficiente */
function ensureSpace(doc: jsPDF, exam: BuiltExam, role: Role, y: number, needed: number): number {
  if (y + needed > BOTTOM) {
    doc.addPage();
    drawRunningHeader(doc, exam, role);
    return CONTENT_TOP;
  }
  return y;
}

function fitFontSize(doc: jsPDF, text: string, style: string, maxWidth: number, start: number, min: number): number {
  let size = start;
  doc.setFont('helvetica', style);
  while (size > min) {
    doc.setFontSize(size);
    if (doc.getTextWidth(text) <= maxWidth) break;
    size -= 0.5;
  }
  return size;
}

function reserveLabel(exam: BuiltExam): string {
  if (exam.reserve.length === 0) return '';
  return ` + ${exam.reserve.length} de reserva`;
}

// =====================================================================
//  CUADERNILLO DEL ALUMNO (solo preguntas)
// =====================================================================

const Q_SIZE = 10;
const O_SIZE = 9.3;
const LH_Q = 4.7;
const LH_O = 4.2;
const NUM_W = 9;
const OPT_LETTER_W = 6.2;
const Q_GAP = 3.6;

function measureQuestion(doc: jsPDF, eq: ExamQuestion): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(Q_SIZE);
  const qLines = doc.splitTextToSize(safe(eq.q), CW - NUM_W);
  let h = qLines.length * LH_Q + 1.6;
  doc.setFontSize(O_SIZE);
  for (let i = 0; i < 4; i++) {
    const lines = doc.splitTextToSize(safe(eq.opts[i]), CW - NUM_W - OPT_LETTER_W);
    h += lines.length * LH_O + 0.7;
  }
  return h + Q_GAP;
}

function drawQuestion(doc: jsPDF, eq: ExamQuestion, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(Q_SIZE);
  doc.setTextColor(...NAVY);
  doc.text(`${eq.num}.`, M.left, y);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...TEXT);
  const qLines = doc.splitTextToSize(safe(eq.q), CW - NUM_W) as string[];
  qLines.forEach((ln, i) => doc.text(ln, M.left + NUM_W, y + i * LH_Q));
  y += qLines.length * LH_Q + 1.6;

  doc.setFontSize(O_SIZE);
  for (let i = 0; i < 4; i++) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...NAVY_SOFT);
    doc.text(`${LETTERS[i]})`, M.left + NUM_W, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(38, 48, 64);
    const lines = doc.splitTextToSize(safe(eq.opts[i]), CW - NUM_W - OPT_LETTER_W) as string[];
    lines.forEach((ln, k) => doc.text(ln, M.left + NUM_W + OPT_LETTER_W, y + k * LH_O));
    y += lines.length * LH_O + 0.7;
  }
  return y + Q_GAP;
}

function drawSectionTitle(doc: jsPDF, title: string, y: number, note?: string): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text(safe(title), M.left, y);
  if (note) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(...GRAY);
    doc.text(safe(note), M.left, y + 5);
    return y + 9;
  }
  return y + 5;
}

export function buildStudentPdf(exam: BuiltExam): PdfOutput {
  const doc = newDoc();
  const titleLines = safe(exam.title);

  // ---- Cabecera de portada ----
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE.w, 40, 'F');
  doc.setFillColor(...AMBER);
  doc.rect(0, 40, PAGE.w, 1.6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...AMBER_LIGHT);
  doc.text('CAP PROF  ·  GENERADOR DE EXÁMENES', M.left, 11);
  drawHeaderLogo(doc, 5);

  const titleSize = fitFontSize(doc, titleLines, 'bold', CW, 17, 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(titleSize);
  doc.setTextColor(255, 255, 255);
  doc.text(titleLines, M.left, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.6);
  doc.setTextColor(210, 222, 240);
  const subLines = doc.splitTextToSize(safe(exam.subtitle), CW) as string[];
  subLines.slice(0, 2).forEach((ln, i) => doc.text(ln, M.left, 29 + i * 4.4));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.3);
  doc.setTextColor(...AMBER_LIGHT);
  doc.text('CUADERNILLO DEL ALUMNO', PAGE.w - M.right, 35.8, { align: 'right' });

  // ---- Recuadro de datos del examen ----
  let y = 48;
  doc.setFillColor(...PANEL);
  doc.roundedRect(M.left, y, CW, 22, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  const line1Parts = [
    `Preguntas: ${exam.total}${reserveLabel(exam)}`,
    exam.durationText ? `Tiempo: ${exam.durationText}` : '',
    `Aprobado: ${exam.isOfficial ? exam.passText : 'la mitad de los puntos posibles'}`,
  ].filter(Boolean);
  doc.text(safe(line1Parts.join('   ·   ')), M.left + 4, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.4);
  doc.setTextColor(...GRAY);
  doc.text(
    'Puntuación: acierto +1 punto  ·  error -0,5 puntos  ·  en blanco 0 puntos  ·  solo una respuesta por pregunta',
    M.left + 4,
    y + 15,
  );
  y += 22 + 12;

  // ---- Nombre y fecha ----
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...NAVY);
  doc.text('Nombre y apellidos:', M.left, y);
  const nameLabelW = doc.getTextWidth('Nombre y apellidos:');
  doc.setDrawColor(150, 160, 178);
  doc.setLineWidth(0.25);
  doc.line(M.left + nameLabelW + 2, y + 1, M.left + 110, y + 1);
  doc.text('Fecha:', M.left + 118, y);
  doc.line(M.left + 118 + doc.getTextWidth('Fecha:') + 2, y + 1, M.left + CW, y + 1);
  y += 12;

  // ---- Instrucciones ----
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...AMBER);
  doc.text('INSTRUCCIONES', M.left, y);
  y += 5.4;

  const instructions = [
    '1. Marque con una X una sola respuesta por pregunta. Si marca dos o más, la pregunta no puntúa.',
    '2. Cada acierto suma 1 punto y cada error resta 0,5 puntos. Las preguntas en blanco no puntúan.',
  ];
  if (exam.reserve.length > 0) {
    instructions.push(
      `3. Las preguntas de reserva (al final, de la ${exam.total + 1} a la ${exam.total + exam.reserve.length}) sustituyen a las que se anulen.`,
    );
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT);
  for (const ln of instructions) {
    const wrapped = doc.splitTextToSize(safe(ln), CW) as string[];
    for (const w of wrapped) {
      doc.text(w, M.left, y);
      y += 4.2;
    }
    y += 0.6;
  }

  y += 2.5;
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.line(M.left, y, PAGE.w - M.right, y);
  y += 8;

  // ---- Preguntas ----
  y = drawSectionTitle(doc, 'PREGUNTAS', y, exam.reserve.length > 0 ? `De la 1 a la ${exam.total}` : undefined);
  y += 3;

  for (const eq of exam.questions) {
    const h = measureQuestion(doc, eq);
    y = ensureSpace(doc, exam, 'student', y, h);
    y = drawQuestion(doc, eq, y);
  }

  // ---- Preguntas de reserva ----
  if (exam.reserve.length > 0) {
    const firstH = measureQuestion(doc, exam.reserve[0]);
    if (y + 22 + firstH > BOTTOM) {
      doc.addPage();
      drawRunningHeader(doc, exam, 'student');
      y = CONTENT_TOP;
    } else {
      y += 8;
    }
    y = drawSectionTitle(
      doc,
      'PREGUNTAS DE RESERVA',
      y,
      `De la ${exam.total + 1} a la ${exam.total + exam.reserve.length}. Sustituyen a las preguntas que se anulen.`,
    );
    y += 3;
    for (const eq of exam.reserve) {
      const h = measureQuestion(doc, eq);
      y = ensureSpace(doc, exam, 'student', y, h);
      y = drawQuestion(doc, eq, y);
    }
  }

  drawFooters(doc, exam);
  return finish(doc);
}

// =====================================================================
//  SOLUCIONARIO DEL PROFESOR
// =====================================================================

const GRID_COLS = 5;
const GRID_ROW_H = 6.4;

function drawGridRows(doc: jsPDF, exam: BuiltExam, items: ExamQuestion[], y: number): number {
  const cellW = CW / GRID_COLS;
  for (let r = 0; r * GRID_COLS < items.length; r++) {
    y = ensureSpace(doc, exam, 'teacher', y, GRID_ROW_H);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(M.left, y + GRID_ROW_H - 0.6, M.left + CW, y + GRID_ROW_H - 0.6);
    for (let c = 0; c < GRID_COLS; c++) {
      const it = items[r * GRID_COLS + c];
      if (!it) continue;
      const x = M.left + c * cellW;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...GRAY);
      doc.text(`${it.num}`, x + 2, y + GRID_ROW_H - 2.3);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.6);
      doc.setTextColor(...NAVY);
      doc.text(LETTERS[it.answer], x + 12, y + GRID_ROW_H - 2.3);
    }
    y += GRID_ROW_H;
  }
  return y;
}

function measureDetail(doc: jsPDF, eq: ExamQuestion): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const qLines = doc.splitTextToSize(safe(eq.q), CW - 8) as string[];
  let h = qLines.length * 4.2 + 0.8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  const prefixW = doc.getTextWidth('Respuesta correcta:') + 2;
  const ansLines = doc.splitTextToSize(
    safe(`${LETTERS[eq.answer]}) ${eq.opts[eq.answer]}`),
    CW - 8 - prefixW,
  ) as string[];
  h += ansLines.length * 4.2 + 0.6;

  const extras: string[] = [];
  if (eq.norma) extras.push(`Norma: ${eq.norma}`);
  if (eq.ref && eq.ref !== eq.norma && !/^sin referencias/i.test(eq.ref)) extras.push(`Referencia doctrinal: ${eq.ref}`);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  for (const ex of extras) {
    const lines = doc.splitTextToSize(safe(ex), CW - 8) as string[];
    h += lines.length * 3.6 + 0.3;
  }
  return h + 3.4;
}

function drawDetail(doc: jsPDF, eq: ExamQuestion, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...NAVY);
  doc.text(`${eq.num}.`, M.left, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...TEXT);
  const qLines = doc.splitTextToSize(safe(eq.q), CW - 8) as string[];
  qLines.forEach((ln, i) => doc.text(ln, M.left + 8, y + i * 4.2));
  y += qLines.length * 4.2 + 0.8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...AMBER);
  doc.text('Respuesta correcta:', M.left + 8, y);
  const prefixW = doc.getTextWidth('Respuesta correcta:') + 2;
  doc.setTextColor(...NAVY);
  const ansLines = doc.splitTextToSize(
    safe(`${LETTERS[eq.answer]}) ${eq.opts[eq.answer]}`),
    CW - 8 - prefixW,
  ) as string[];
  ansLines.forEach((ln, i) => doc.text(ln, M.left + 8 + prefixW, y + i * 4.2));
  y += ansLines.length * 4.2 + 0.6;

  const extras: string[] = [];
  if (eq.norma) extras.push(`Norma: ${eq.norma}`);
  if (eq.ref && eq.ref !== eq.norma && !/^sin referencias/i.test(eq.ref)) extras.push(`Referencia doctrinal: ${eq.ref}`);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...GRAY);
  for (const ex of extras) {
    const lines = doc.splitTextToSize(safe(ex), CW - 8) as string[];
    lines.forEach((ln, i) => doc.text(ln, M.left + 8, y + i * 3.6));
    y += lines.length * 3.6 + 0.3;
  }
  return y + 3.4;
}

export function buildTeacherPdf(exam: BuiltExam): PdfOutput {
  const doc = newDoc();

  // ---- Cabecera de portada ----
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE.w, 38, 'F');
  doc.setFillColor(...AMBER);
  doc.rect(0, 38, PAGE.w, 1.6, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...AMBER_LIGHT);
  doc.text('CAP PROF  ·  DOCUMENTO DEL PROFESOR', M.left, 11);
  drawHeaderLogo(doc, 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(255, 255, 255);
  doc.text('Solucionario del examen', M.left, 21.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.6);
  doc.setTextColor(210, 222, 240);
  doc.text(safe(exam.title), M.left, 29.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.3);
  doc.setTextColor(...AMBER_LIGHT);
  doc.text('RESPUESTAS CORRECTAS', PAGE.w - M.right, 35.8, { align: 'right' });

  // ---- Recuadro de datos ----
  let y = 46;
  doc.setFillColor(...PANEL);
  doc.roundedRect(M.left, y, CW, 20, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.3);
  doc.setTextColor(...NAVY);
  const l1 = [
    `Preguntas: ${exam.total}${reserveLabel(exam)}`,
    exam.durationText ? `Tiempo: ${exam.durationText}` : '',
    `Aprobado: ${exam.isOfficial ? exam.passText : 'la mitad de los puntos posibles'}`,
    `Generado: ${fmtDate(exam.generatedAt)}`,
  ].filter(Boolean);
  doc.text(safe(l1.join('   ·   ')), M.left + 4, y + 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(...GRAY);
  doc.text(
    'La letra correcta corresponde al orden de las respuestas del cuadernillo del alumno (preguntas y respuestas mezcladas si así se eligió).',
    M.left + 4,
    y + 14,
  );
  y += 20 + 11;

  // ---- Plantilla de respuestas ----
  y = drawSectionTitle(doc, 'PLANTILLA DE RESPUESTAS', y, `Preguntas 1 a ${exam.total}`);
  y += 2;
  y = drawGridRows(doc, exam, exam.questions, y);

  if (exam.reserve.length > 0) {
    y = ensureSpace(doc, exam, 'teacher', y, 6 + GRID_ROW_H);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(...NAVY);
    doc.text(
      safe(`Reserva (preguntas ${exam.total + 1} a ${exam.total + exam.reserve.length})`),
      M.left,
      y + 3,
    );
    y += 5.5;
    y = drawGridRows(doc, exam, exam.reserve, y);
  }

  // ---- Respuestas detalladas ----
  y = ensureSpace(doc, exam, 'teacher', y, 16 + 24);
  y += 10;
  y = drawSectionTitle(doc, 'RESPUESTAS DETALLADAS', y, 'Solución, texto de la respuesta correcta y referencia normativa');
  y += 4;

  for (const eq of exam.questions) {
    const h = measureDetail(doc, eq);
    y = ensureSpace(doc, exam, 'teacher', y, h);
    y = drawDetail(doc, eq, y);
  }

  if (exam.reserve.length > 0) {
    y = ensureSpace(doc, exam, 'teacher', y, 18);
    y += 5;
    y = drawSectionTitle(
      doc,
      'PREGUNTAS DE RESERVA',
      y,
      `Preguntas ${exam.total + 1} a ${exam.total + exam.reserve.length}. Se usan para sustituir preguntas anuladas.`,
    );
    y += 4;
    for (const eq of exam.reserve) {
      const h = measureDetail(doc, eq);
      y = ensureSpace(doc, exam, 'teacher', y, h);
      y = drawDetail(doc, eq, y);
    }
  }

  drawFooters(doc, exam);
  return finish(doc);
}
