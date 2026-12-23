import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  BLOCKS,
  CAP_INFO,
  KIND_INFO,
  objectivesOfBlock,
  type BlockId,
  type CapType,
  type ExamKind,
  type SelectionMode,
} from './data/catalog';
import { BANK_COUNT, BANK_UPDATED, availableOf } from './data';
import {
  buildExam,
  defaultSectionCounts,
  moveQuestionOption,
  setQuestionCorrect,
  setQuestionOptionText,
  examFileNames,
  planOfficial,
  planSections,
  scaleSectionCounts,
  suggestForBlock,
  type BuiltExam,
  type ExamConfig,
  type ExamQuestion,
  type ExamPlan,
} from './lib/exam';
import { buildStudentPdf, buildTeacherPdf, type PdfOutput } from './lib/pdf';
import { saveBothPdfs, savePdf } from './lib/save';

interface Generated {
  exam: BuiltExam;
  student: PdfOutput;
  teacher: PdfOutput;
  names: { student: string; teacher: string };
}

const LETTERS = ['A', 'B', 'C', 'D'];

type ToastKind = 'ok' | 'err' | 'info';
interface Toast {
  kind: ToastKind;
  text: string;
}

// ---------------------------------------------------------------------------
//  Iconos (SVG en línea)
// ---------------------------------------------------------------------------
function IconTruck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 6.5h11v9h-11z" />
      <path d="M13.5 9.5h4l3 3v3h-7z" />
      <circle cx="7" cy="17.5" r="1.9" />
      <circle cx="17" cy="17.5" r="1.9" />
    </svg>
  );
}
function IconBus() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="3.5" width="14" height="14" rx="2.2" />
      <path d="M5 9.5h14M8 17.5v2.5M16 17.5v2.5M8 13.5h.01M16 13.5h.01" />
    </svg>
  );
}
function IconFile() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 3h7l4.5 4.5V21h-11.5z" />
      <path d="M13.5 3v4.5H18M9.5 12h5.5M9.5 16h5.5" />
    </svg>
  );
}
function IconKey() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2" />
    </svg>
  );
}
function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11M7.5 11.5L12 16l4.5-4.5M5 20h14" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
function IconCheckCircle() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.3l2.8 2.8L16 9.5" />
    </svg>
  );
}
function IconReset() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4M4.5 4.5V9H9" />
    </svg>
  );
}
function IconBookmark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 4h10v16l-5-3.5L7 20z" />
    </svg>
  );
}
function IconChevron() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9.5l6 6 6-6" />
    </svg>
  );
}
function IconUpdate() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 12a8 8 0 0 1-13.7 5.6M4 12a8 8 0 0 1 13.7-5.6" />
      <path d="M18 3.5v3.2h-3.2M6 20.5v-3.2h3.2" />
    </svg>
  );
}
function IconFolder() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    </svg>
  );
}
function IconShuffle() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 7h3c4 0 7 10 11 10h3M17 14l3 3-3 3M3.5 17h3c1.4 0 2.6-1 3.6-2.4M13.6 9.3C14.5 8 15.5 7 17 7h3M17 4l3 3-3 3" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
//  Componentes pequeños
// ---------------------------------------------------------------------------
function StepTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="step-head">
      <span className="step-num">{n}</span>
      <div>
        <h2 className="step-title">{title}</h2>
        {hint && <p className="step-hint">{hint}</p>}
      </div>
    </div>
  );
}

function ChoiceCard({
  selected,
  onClick,
  icon,
  title,
  sub,
  meta,
}: {
  selected: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  sub: string;
  meta: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={`choice${selected ? ' selected' : ''}`}
      onClick={onClick}
    >
      <span className="choice-radio" aria-hidden="true">{selected && <span className="choice-dot" />}</span>
      <span className="choice-icon">{icon}</span>
      <span className="choice-body">
        <span className="choice-title">{title}</span>
        <span className="choice-sub">{sub}</span>
        <span className="choice-meta">{meta}</span>
      </span>
    </button>
  );
}

function SwitchRow({
  checked,
  onChange,
  title,
  desc,
  icon,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  desc: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`switch-row${checked ? ' on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-icon">{icon}</span>
      <span className="switch-text">
        <span className="switch-title">{title}</span>
        <span className="switch-desc">{desc}</span>
      </span>
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
//  App
// ---------------------------------------------------------------------------
export default function App() {
  const isDesktop = Boolean(window.capDesktop);

  const [cap, setCap] = useState<CapType>('mercancias');
  const [kind, setKind] = useState<ExamKind>('inicial');
  const [mode, setMode] = useState<SelectionMode>('oficial');
  const [shuffleAnswers, setShuffleAnswers] = useState(true);
  const [specificPlacement, setSpecificPlacement] = useState<'mixed' | 'first'>('mixed');
  const [sectionCounts, setSectionCounts] = useState<Record<string, number>>(() =>
    defaultSectionCounts('mercancias', 'inicial'),
  );
  const [targetDraft, setTargetDraft] = useState<string | null>(null);
  const [collapsedBlocks, setCollapsedBlocks] = useState<Record<string, boolean>>({});
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [preview, setPreview] = useState<BuiltExam | null>(null);
  const [showAnswers, setShowAnswers] = useState(false);
  const [editingNum, setEditingNum] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const plan: ExamPlan = useMemo(
    () => (mode === 'oficial' ? planOfficial(cap, kind) : planSections(sectionCounts)),
    [mode, cap, kind, sectionCounts],
  );

  const sectionTotal = useMemo(() => planSections(sectionCounts).total, [sectionCounts]);
  const selectedTotal = mode === 'oficial' ? plan.total : sectionTotal;
  const effectiveReserve = mode === 'oficial' ? KIND_INFO[kind].reserve : 0;

  // Rango posible de la cantidad total en modo "secciones" según lo marcado
  const targetRange = useMemo(() => {
    let min = 0;
    let max = 0;
    for (const b of BLOCKS) {
      for (const o of objectivesOfBlock(b.id)) {
        if ((sectionCounts[o.file] ?? 0) > 0) {
          min += 1;
          max += availableOf(o.file);
        }
      }
    }
    return { min, max };
  }, [sectionCounts]);

  const targetParsed = targetDraft === null ? sectionTotal : Math.floor(Number(targetDraft));
  const targetValid =
    sectionTotal > 0 &&
    targetDraft !== '' &&
    Number.isFinite(targetParsed) &&
    targetParsed >= targetRange.min &&
    targetParsed <= targetRange.max;

  // Cualquier cambio de configuración invalida el examen ya generado
  function clearResult() {
    setGenerated(null);
    setPreview(null);
    setShowAnswers(false);
    setEditingNum(null);
    setToast(null);
    setTargetDraft(null);
  }

  function applyTargetTotal() {
    if (!targetValid) return;
    const next = scaleSectionCounts(sectionCounts, targetParsed);
    setSectionCounts(next);
    clearResult();
    setToast({ kind: 'ok', text: `Reparto ajustado a ${targetParsed} preguntas en las secciones marcadas.` });
  }

  function chooseCap(next: CapType) {
    if (next === cap) return;
    setCap(next);
    if (mode === 'secciones') setSectionCounts(defaultSectionCounts(next, kind));
    clearResult();
  }

  function chooseKind(next: ExamKind) {
    if (next === kind) return;
    setKind(next);
    if (mode === 'secciones') setSectionCounts(defaultSectionCounts(cap, next));
    clearResult();
  }

  function chooseMode(next: SelectionMode) {
    if (next === mode) return;
    setMode(next);
    if (next === 'secciones') setSectionCounts(defaultSectionCounts(cap, kind));
    clearResult();
  }

  function toggleCollapsed(blockId: BlockId) {
    setCollapsedBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  }

  function setCount(file: string, raw: string, max: number) {
    const n = raw === '' ? 0 : Math.max(0, Math.min(max, Math.floor(Number(raw) || 0)));
    setSectionCounts((prev) => ({ ...prev, [file]: n }));
    clearResult();
  }

  function toggleObjective(file: string, max: number, suggested: number) {
    setSectionCounts((prev) => {
      const cur = prev[file] ?? 0;
      return { ...prev, [file]: cur > 0 ? 0 : Math.max(1, Math.min(max, suggested)) };
    });
    clearResult();
  }

  function toggleBlock(blockId: BlockId) {
    const objs = objectivesOfBlock(blockId);
    const allIncluded = objs.every((o) => (sectionCounts[o.file] ?? 0) > 0);
    const suggested = suggestForBlock(blockId);
    setSectionCounts((prev) => {
      const next = { ...prev };
      for (const o of objs) {
        next[o.file] = allIncluded ? 0 : Math.max(next[o.file] ?? 0, suggested[o.file] ?? 1);
      }
      return next;
    });
    clearResult();
  }

  function resetSections() {
    setSectionCounts(defaultSectionCounts(cap, kind));
    clearResult();
  }

  function clearSections() {
    const zeros: Record<string, number> = {};
    for (const block of BLOCKS) for (const o of objectivesOfBlock(block.id)) zeros[o.file] = 0;
    setSectionCounts(zeros);
    clearResult();
  }

  async function handleBuildExam() {
    if (busy || selectedTotal <= 0) return;
    setBusy(true);
    setToast(null);
    // deja que la interfaz pinte el estado "generando"
    await new Promise((r) => setTimeout(r, 60));
    try {
      const config: ExamConfig = {
        cap,
        kind,
        mode,
        shuffleQuestions: true,
        shuffleAnswers,
        specificPlacement,
        sectionCounts,
      };
      const exam = buildExam(config);
      setPreview(exam);
      setShowAnswers(false);
      setEditingNum(null);
      setGenerated(null);
      setToast({
        kind: 'ok',
        text: `Examen listo: ${exam.total} preguntas${exam.reserve.length ? ` + ${exam.reserve.length} de reserva` : ''}. Revisa las preguntas y genera los PDF.`,
      });
      setTimeout(() => document.getElementById('preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setToast({ kind: 'err', text: `No se pudo generar el examen: ${msg}` });
    } finally {
      setBusy(false);
    }
  }

  async function handleGeneratePdf() {
    if (busy || !preview) return;
    setBusy(true);
    setToast(null);
    await new Promise((r) => setTimeout(r, 60));
    try {
      const exam = preview;
      const student = buildStudentPdf(exam);
      const teacher = buildTeacherPdf(exam);
      const names = examFileNames(exam);
      setGenerated({ exam, student, teacher, names });
      setToast({ kind: 'ok', text: `PDF generados: ${exam.total} preguntas${exam.reserve.length ? ` + ${exam.reserve.length} de reserva` : ''}.` });
      setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setToast({ kind: 'err', text: `No se pudieron generar los PDF: ${msg}` });
    } finally {
      setBusy(false);
    }
  }

  function handleMoveOption(q: ExamQuestion, index: number, dir: -1 | 1) {
    if (!preview) return;
    setPreview(moveQuestionOption(preview, q.num, index, dir));
    setGenerated(null);
    setToast(null);
  }

  function handleEditOptionText(q: ExamQuestion, index: number, text: string) {
    if (!preview) return;
    setPreview(setQuestionOptionText(preview, q.num, index, text));
    setGenerated(null);
    setToast(null);
  }

  function handleSetCorrect(q: ExamQuestion, index: number) {
    if (!preview) return;
    setPreview(setQuestionCorrect(preview, q.num, index));
    setGenerated(null);
    setToast(null);
  }

  function report(res: { ok: boolean; canceled?: boolean; message: string }) {
    if (res.ok) setToast({ kind: 'ok', text: res.message });
    else if (res.canceled) setToast({ kind: 'info', text: res.message });
    else setToast({ kind: 'err', text: res.message });
  }

  async function handleCheckUpdate() {
    if (!window.capDesktop || typeof window.capDesktop.checkUpdate !== 'function') return;
    setCheckingUpdate(true);
    setToast({ kind: 'info', text: 'Buscando actualización…' });
    try {
      const res = await window.capDesktop.checkUpdate();
      if (res.status === 'not-available') {
        setToast({ kind: 'ok', text: `Ya tienes la última versión (${res.version ?? 'actual'}).` });
      } else if (res.status === 'available') {
        setToast({
          kind: 'ok',
          text: `Nueva versión ${res.version} disponible. Descargando en segundo plano; podrás reiniciar cuando termine.`,
        });
      } else if (res.status === 'unsupported') {
        setToast({ kind: 'info', text: res.message ?? 'La actualización automática solo está disponible en la versión instalada de Windows.' });
      } else {
        setToast({ kind: 'err', text: `No se pudo comprobar la actualización: ${res.message ?? 'error desconocido'}` });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setToast({ kind: 'err', text: `No se pudo comprobar la actualización: ${msg}` });
    } finally {
      setCheckingUpdate(false);
    }
  }

  async function handleSave(which: 'student' | 'teacher') {
    if (!generated) return;
    const bytes = which === 'student' ? generated.student.bytes : generated.teacher.bytes;
    const name = which === 'student' ? generated.names.student : generated.names.teacher;
    report(await savePdf(name, bytes));
  }

  async function handleSaveBoth() {
    if (!generated) return;
    report(
      await saveBothPdfs([
        { name: generated.names.student, bytes: generated.student.bytes },
        { name: generated.names.teacher, bytes: generated.teacher.bytes },
      ]),
    );
  }

  const planByBlock = BLOCKS.map((b) => ({
    block: b,
    groups: plan.groups.filter((g) => g.block === b.id),
  })).filter((x) => x.groups.length > 0);

  const exampleTitle =
    kind === 'inicial'
      ? `Examen CAP inicial · ${CAP_INFO[cap].name}`
      : `Examen CAP ampliación · ${CAP_INFO[cap].name}`;

  return (
    <div className="app">
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand">
            <img className="brand-logo" src="./logo-mark.png" alt="CAP Prof" width={40} height={40} />
            <div className="brand-text">
              <span className="brand-name">CAP Prof</span>
              <span className="brand-sub">Generador de exámenes CAP</span>
            </div>
          </div>
          <div className="topbar-right">
            <div className="bank-pill" title="Preguntas oficiales del Ministerio de Transportes">
              <span className="bank-dot" />
              Banco oficial {BANK_UPDATED}
              <span className="bank-count">{BANK_COUNT.toLocaleString('es-ES')} preguntas</span>
            </div>
            {isDesktop && (
              <button
                type="button"
                className="btn btn-small btn-ghost update-btn"
                onClick={handleCheckUpdate}
                disabled={checkingUpdate}
                title="Buscar una versión nueva de CAP Prof"
              >
                <IconUpdate /> {checkingUpdate ? 'Comprobando…' : 'Buscar actualización'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="shell">
        <section className="hero">
          <h1>
            Prepara exámenes CAP <span className="hl">listos para imprimir</span>
          </h1>
          <p>
            Elige el CAP, el tipo de prueba y las secciones. La app crea dos PDF: el cuadernillo del alumno
            (solo preguntas) y el solucionario del profesor.
          </p>
          <div className="hero-tags">
            <span className="tag">Mercancías · Camión C / C+E</span>
            <span className="tag">Viajeros · Autobús D</span>
            <span className="tag">CAP inicial y ampliación</span>
            <span className="tag">Desde secciones</span>
          </div>
        </section>

        <section className="card">
          <StepTitle n={1} title="¿Qué CAP quieres preparar?" />

          <div className="choice-grid" role="radiogroup" aria-label="Tipo de CAP">
            <ChoiceCard
              selected={cap === 'mercancias'}
              onClick={() => chooseCap('mercancias')}
              icon={<IconTruck />}
              title="Mercancías"
              sub="Camión · permisos C / C+E"
              meta={
                kind === 'inicial'
                  ? 'Sección 1 (común) + Sección 2 (mercancías)'
                  : 'Prueba específica de mercancías · Sección 2'
              }
            />
            <ChoiceCard
              selected={cap === 'viajeros'}
              onClick={() => chooseCap('viajeros')}
              icon={<IconBus />}
              title="Viajeros"
              sub="Autobús · permiso D"
              meta={
                kind === 'inicial'
                  ? 'Sección 1 (común) + Sección 3 (viajeros)'
                  : 'Prueba específica de viajeros · Sección 3'
              }
            />
          </div>

          <div className="step-divider" />

          <StepTitle n={2} title="¿Qué examen necesitas?" />

          <div className="choice-grid" role="radiogroup" aria-label="Tipo de examen">
            <ChoiceCard
              selected={kind === 'inicial'}
              onClick={() => chooseKind('inicial')}
              icon={<IconFile />}
              title="CAP inicial"
              sub="100 preguntas + 3 de reserva · 2 horas"
              meta="75 comunes + 25 específicas · Aprobado: 50 puntos"
            />
            <ChoiceCard
              selected={kind === 'ampliacion'}
              onClick={() => chooseKind('ampliacion')}
              icon={<IconKey />}
              title="Ampliación / promoción"
              sub="25 preguntas + 1 de reserva · 30 minutos"
              meta={`Solo ${CAP_INFO[cap].name.toLowerCase()} · Aprobado: 12,5 puntos`}
            />
          </div>
          {kind === 'ampliacion' && (
            <p className="inline-note">
              <strong>Ampliación:</strong> el alumno ya tiene el CAP de la otra actividad y solo se examina de la parte
              específica de {CAP_INFO[cap].name.toLowerCase()} (Sección {cap === 'mercancias' ? '2' : '3'}).
            </p>
          )}

          <div className="step-divider" />

          <StepTitle
            n={3}
            title="Preguntas del examen"
            hint="Usa el reparto oficial por objetivos o elige tú mismo las secciones y cuántas preguntas sacar de cada una."
          />

          <div className="seg" role="tablist" aria-label="Origen de las preguntas">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'oficial'}
              className={`seg-btn${mode === 'oficial' ? ' active' : ''}`}
              onClick={() => chooseMode('oficial')}
            >
              Reparto oficial
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'secciones'}
              className={`seg-btn${mode === 'secciones' ? ' active' : ''}`}
              onClick={() => chooseMode('secciones')}
            >
              Elegir desde secciones
            </button>
          </div>

          {mode === 'oficial' ? (
            <div className="plan">
              <div className="plan-headline">
                <span className="plan-big">{plan.total}</span>
                <span>
                  preguntas{effectiveReserve > 0 ? ` + ${effectiveReserve} de reserva` : ''} ·{' '}
                  <strong>{exampleTitle}</strong>
                </span>
              </div>
              {planByBlock.map(({ block, groups }) => (
                <div className="plan-block" key={block.id}>
                  <div className="plan-block-head">
                    <span className="sec-tag">{block.section}</span>
                    <strong>{block.label}</strong>
                    <span className="plan-count">
                      {groups.reduce((s, g) => s + g.count, 0)} preguntas
                    </span>
                  </div>
                  <ul className="plan-list">
                    {groups.map((g) => (
                      <li key={g.file}>
                        <span className="code-badge">{g.code}</span>
                        <span className="plan-obj">{g.title}</span>
                        <span className="plan-n" title={`${g.count} de ${g.available} disponibles`}>
                          {g.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {effectiveReserve > 0 && (
                <div className="plan-reserve">
                  <IconBookmark />
                  <span>
                    Se añaden <strong>{effectiveReserve}</strong>{' '}
                    {effectiveReserve === 1 ? 'pregunta de reserva' : 'preguntas de reserva'} al final (números{' '}
                    {plan.total + 1}–{plan.total + effectiveReserve}) para sustituir posibles anulaciones.
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="sections">
              <div className="sections-toolbar">
                <p>
                  Marca las secciones o módulos que quieras incluir y ajusta cuántas preguntas sacar de cada objetivo.
                  Se seleccionan preguntas al azar del banco.
                </p>
                <div className="sections-tools">
                  <button type="button" className="btn btn-small btn-ghost" onClick={resetSections}>
                    <IconReset /> Reparto sugerido
                  </button>
                  <button type="button" className="btn btn-small btn-ghost" onClick={clearSections}>
                    Vaciar
                  </button>
                </div>
              </div>

              {BLOCKS.map((b) => {
                const objs = objectivesOfBlock(b.id);
                const blockAvailable = objs.reduce((s, o) => s + availableOf(o.file), 0);
                const includedCount = objs.filter((o) => (sectionCounts[o.file] ?? 0) > 0).length;
                const allIncluded = includedCount === objs.length;
                const blockSelected = objs.reduce((s, o) => s + (sectionCounts[o.file] ?? 0), 0);
                const isCollapsed = Boolean(collapsedBlocks[b.id]);
                return (
                  <section className={`block-group${includedCount > 0 ? ' has-selection' : ''}`} key={b.id}>
                    <header className={`block-head${isCollapsed ? ' collapsed' : ''}`}>
                      <button
                        type="button"
                        className={`mini-check${allIncluded ? ' on' : includedCount > 0 ? ' partial' : ''}`}
                        onClick={() => toggleBlock(b.id)}
                        aria-pressed={allIncluded}
                        aria-label={`Incluir toda la ${b.section}: ${b.label}`}
                      >
                        {allIncluded ? <IconCheck /> : includedCount > 0 ? <span className="mini-dash" /> : null}
                      </button>
                      <button
                        type="button"
                        className="block-toggle"
                        onClick={() => toggleCollapsed(b.id)}
                        aria-expanded={!isCollapsed}
                        aria-controls={`block-objs-${b.id}`}
                        aria-label={`${isCollapsed ? 'Desplegar' : 'Plegar'} ${b.section}: ${b.label}`}
                      >
                        <span className="block-info">
                          <span className="block-title">
                            <span className="sec-tag">{b.section}</span>
                            {b.label}
                          </span>
                          <span className="block-hint">
                            {b.hint} · {blockAvailable} preguntas disponibles
                          </span>
                        </span>
                        <span className={`block-selected${blockSelected > 0 ? ' active' : ''}`}>
                          {blockSelected > 0 ? `${blockSelected} sel.` : 'Sin seleccionar'}
                        </span>
                        <span className={`block-chevron${isCollapsed ? '' : ' open'}`} aria-hidden="true">
                          <IconChevron />
                        </span>
                      </button>
                    </header>
                    {!isCollapsed && (
                    <div className="obj-list" id={`block-objs-${b.id}`}>
                      {objs.map((o) => {
                        const av = availableOf(o.file);
                        const c = sectionCounts[o.file] ?? 0;
                        return (
                          <div className={`obj-row${c > 0 ? ' active' : ''}`} key={o.file}>
                            <button
                              type="button"
                              className={`mini-check${c > 0 ? ' on' : ''}`}
                              onClick={() => toggleObjective(o.file, av, b.defaultPerObjective)}
                              aria-pressed={c > 0}
                              aria-label={`Incluir el objetivo ${o.code}`}
                            >
                              {c > 0 ? <IconCheck /> : null}
                            </button>
                            <span className="code-badge">{o.code}</span>
                            <span className="obj-title">
                              {o.title}
                              <span className="obj-avail"> · {av} disponibles</span>
                            </span>
                            <input
                              className="obj-input"
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={av}
                              value={c}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) => setCount(o.file, e.currentTarget.value, av)}
                              aria-label={`Número de preguntas del objetivo ${o.code}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    )}
                  </section>
                );
              })}

              <div className="totals">
                <span>
                  Total seleccionado: <strong>{sectionTotal} preguntas</strong>
                </span>
                {sectionTotal === 0 && <span className="totals-warn">Marca al menos una sección con preguntas.</span>}
              </div>

              <div className="target-box">
                <div className="target-info">
                  <label className="target-label" htmlFor="target-total">
                    Cantidad de preguntas para el PDF
                  </label>
                  <span className="target-hint">
                    {sectionTotal === 0
                      ? 'Marca al menos una sección para fijar la cantidad.'
                      : `Reparte esta cantidad entre las secciones marcadas, en proporción a lo elegido. Entre ${targetRange.min} y ${targetRange.max} preguntas.`}
                  </span>
                </div>
                <div className="target-controls">
                  <input
                    id="target-total"
                    className="target-input"
                    type="number"
                    inputMode="numeric"
                    min={targetRange.min}
                    max={targetRange.max}
                    value={targetDraft ?? String(sectionTotal)}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => setTargetDraft(e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') applyTargetTotal();
                    }}
                    disabled={sectionTotal === 0}
                    aria-label="Cantidad total de preguntas para el PDF"
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    onClick={applyTargetTotal}
                    disabled={!targetValid}
                  >
                    Aplicar cantidad
                  </button>
                </div>
                {sectionTotal > 0 && targetDraft !== '' && !targetValid && (
                  <span className="target-warn">
                    Escribe un número entre {targetRange.min} y {targetRange.max}.
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="step-divider" />

          <StepTitle
            n={4}
            title="Opciones de mezcla"
            hint="Recomendado para simular el examen real y evitar que las respuestas se memoricen por posición."
          />

          <div className="switch-list">
            <SwitchRow
              checked={shuffleAnswers}
              onChange={(v) => {
                setShuffleAnswers(v);
                clearResult();
              }}
              icon={<IconShuffle />}
              title="Mezclar el orden de las respuestas"
              desc="Las opciones A–D cambian de sitio en cada pregunta y la solución se ajusta sola."
            />
          </div>

          {mode === 'oficial' && kind === 'inicial' && (
            <div className="specific-order">
              <div className="specific-order-head">
                <strong>Preguntas específicas (25)</strong>
                <span>
                  {CAP_INFO[cap].name}: decide si estas 25 preguntas salen al principio del examen o mezcladas
                  entre las 100.
                </span>
              </div>
              <div className="seg" role="tablist" aria-label="Orden de las preguntas específicas">
                <button
                  type="button"
                  role="tab"
                  aria-selected={specificPlacement === 'mixed'}
                  className={`seg-btn${specificPlacement === 'mixed' ? ' active' : ''}`}
                  onClick={() => {
                    setSpecificPlacement('mixed');
                    clearResult();
                  }}
                >
                  Mezcladas en las 100
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={specificPlacement === 'first'}
                  className={`seg-btn${specificPlacement === 'first' ? ' active' : ''}`}
                  onClick={() => {
                    setSpecificPlacement('first');
                    clearResult();
                  }}
                >
                  Al principio del examen
                </button>
              </div>
            </div>
          )}

          <div className="actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleBuildExam}
              disabled={busy || selectedTotal <= 0}
            >
              {busy ? (
                <>
                  <span className="spinner" aria-hidden="true" /> Generando preguntas…
                </>
              ) : (
                <>
                  <IconFile /> Generar examen
                </>
              )}
            </button>
            <p className="actions-note">
              Primero verás las preguntas para revisarlas y ordenar sus respuestas. Después crearás el cuadernillo
              del alumno y el solucionario del profesor.
            </p>
          </div>
        </section>

        {preview && (
          <section className="preview" id="preview" aria-live="polite">
            <div className="preview-head">
              <div>
                <h3>Vista previa de las preguntas</h3>
                <p>
                  {preview.title} · {preview.total} preguntas
                  {preview.reserve.length > 0 ? ` + ${preview.reserve.length} de reserva` : ''}
                  {preview.durationText ? ` · ${preview.durationText}` : ''}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => setShowAnswers((v) => !v)}
              >
                {showAnswers ? 'Ocultar respuestas correctas' : 'Mostrar respuestas correctas'}
              </button>
            </div>

            <p className="preview-hint">
              Revisa las preguntas antes de crear los PDF. Usa «Editar» para cambiar el texto de las respuestas y
              marcar la correcta. Usa las flechas para cambiar el orden (A–D); la solución se ajusta sola.
            </p>

            <ol className="preview-list">
              {[...preview.questions, ...preview.reserve].map((eq) => (
                <li key={eq.id} className={`preview-q${eq.isReserve ? ' reserve' : ''}`}>
                  <div className="preview-q-head">
                    <span className="preview-num">{eq.num}.</span>
                    <span className="preview-text">{eq.q}</span>
                    {eq.isReserve && <span className="preview-reserve-tag">Reserva</span>}
                    <button
                      type="button"
                      className="btn btn-small btn-ghost preview-edit-btn"
                      onClick={() => setEditingNum((n) => (n === eq.num ? null : eq.num))}
                      aria-pressed={editingNum === eq.num}
                    >
                      {editingNum === eq.num ? 'Listo' : 'Editar'}
                    </button>
                  </div>
                  <ul className="preview-opts">
                    {eq.opts.map((opt, i) => {
                      const editing = editingNum === eq.num;
                      const isCorrect = eq.answer === i;
                      return (
                      <li
                        key={i}
                        className={`preview-opt${(showAnswers || editing) && isCorrect ? ' correct' : ''}`}
                      >
                        <span className="preview-letter">{LETTERS[i]})</span>
                        {editing ? (
                          <input
                            className="preview-opt-input"
                            type="text"
                            value={opt}
                            onChange={(e) => handleEditOptionText(eq, i, e.currentTarget.value)}
                            aria-label={`Texto de la respuesta ${LETTERS[i]} de la pregunta ${eq.num}`}
                          />
                        ) : (
                          <span className="preview-opt-text">{opt}</span>
                        )}
                        {editing ? (
                          <button
                            type="button"
                            className={`mark-btn${isCorrect ? ' on' : ''}`}
                            onClick={() => handleSetCorrect(eq, i)}
                            aria-pressed={isCorrect}
                            title="Marcar como respuesta correcta"
                          >
                            {isCorrect ? 'Correcta' : 'Marcar'}
                          </button>
                        ) : (
                          showAnswers && isCorrect && <span className="preview-correct-tag">Correcta</span>
                        )}
                        <span className="preview-move">
                          <button
                            type="button"
                            className="move-btn"
                            disabled={i === 0}
                            onClick={() => handleMoveOption(eq, i, -1)}
                            aria-label={`Subir la respuesta ${LETTERS[i]} de la pregunta ${eq.num}`}
                            title="Subir"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            className="move-btn"
                            disabled={i === eq.opts.length - 1}
                            onClick={() => handleMoveOption(eq, i, 1)}
                            aria-label={`Bajar la respuesta ${LETTERS[i]} de la pregunta ${eq.num}`}
                            title="Bajar"
                          >
                            ▼
                          </button>
                        </span>
                      </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>

            <div className="preview-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={handleGeneratePdf} disabled={busy}>
                {busy ? (
                  <>
                    <span className="spinner" aria-hidden="true" /> Generando PDF…
                  </>
                ) : (
                  <>
                    <IconFile /> Generar PDF (alumno y profesor)
                  </>
                )}
              </button>
              <button type="button" className="btn btn-ghost" onClick={handleBuildExam} disabled={busy}>
                <IconReset /> Regenerar preguntas
              </button>
            </div>
          </section>
        )}

        {generated && (
          <section className="result" id="result" aria-live="polite">
            <div className="result-head">
              <span className="result-ok">
                <IconCheckCircle />
              </span>
              <div>
                <h3>Examen generado</h3>
                <p>
                  {generated.exam.title} · {generated.exam.total} preguntas
                  {generated.exam.reserve.length > 0 ? ` + ${generated.exam.reserve.length} de reserva` : ''}
                  {generated.exam.durationText ? ` · ${generated.exam.durationText}` : ''}
                </p>
              </div>
            </div>

            <div className="download-grid">
              <div className="download-card">
                <div className="dl-icon student">
                  <IconFile />
                </div>
                <h4>Cuadernillo del alumno</h4>
                <p>Solo preguntas, con cabecera para nombre y fecha. {generated.student.pages} páginas.</p>
                <code className="dl-name">{generated.names.student}</code>
                <button type="button" className="btn btn-amber" onClick={() => handleSave('student')}>
                  <IconDownload /> Descargar PDF del alumno
                </button>
              </div>
              <div className="download-card">
                <div className="dl-icon teacher">
                  <IconKey />
                </div>
                <h4>Solucionario del profesor</h4>
                <p>Plantilla de respuestas, solución detallada y norma de cada pregunta. {generated.teacher.pages} páginas.</p>
                <code className="dl-name">{generated.names.teacher}</code>
                <button type="button" className="btn btn-navy" onClick={() => handleSave('teacher')}>
                  <IconDownload /> Descargar solucionario
                </button>
              </div>
            </div>

            {isDesktop && (
              <button type="button" className="btn btn-ghost btn-block" onClick={handleSaveBoth}>
                <IconFolder /> Guardar los dos PDF en una carpeta
              </button>
            )}

            <p className="result-hint">
              ¿Quieres otro examen? Pulsa «Generar examen» otra vez para obtener preguntas nuevas.
            </p>
          </section>
        )}

        <footer className="foot">
          <p>
            Banco de preguntas: Ministerio de Transportes y Movilidad Sostenible (actualización {BANK_UPDATED};{' '}
            {BANK_COUNT.toLocaleString('es-ES')} preguntas). Material de uso informativo para preparar exámenes del
            certificado de aptitud profesional.
          </p>
        </footer>
      </main>

      {toast && (
        <div className={`toast ${toast.kind}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
