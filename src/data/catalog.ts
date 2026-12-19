// Catálogo de secciones, objetivos y módulos del CAP (fuente: Ministerio de Transportes, marzo 2026)

export type CapType = 'mercancias' | 'viajeros';
export type ExamKind = 'inicial' | 'ampliacion';
export type SelectionMode = 'oficial' | 'secciones';

export type BlockId = 's1' | 's2' | 's3' | 's4' | 's5' | 's45';

export interface BlockMeta {
  id: BlockId;
  section: string;
  label: string;
  short: string;
  hint: string;
  defaultPerObjective: number;
}

export interface ObjectiveMeta {
  file: string; // ruta relativa dentro de fuentes/ (coincide con el campo "f" de questions.json)
  block: BlockId;
  code: string;
  title: string;
}

export const BLOCKS: BlockMeta[] = [
  {
    id: 's1',
    section: 'Sección 1',
    label: 'Formación obligatoria común',
    short: 'Común',
    hint: 'Obligatoria para camión y autobús',
    defaultPerObjective: 7,
  },
  {
    id: 's2',
    section: 'Sección 2',
    label: 'Formación obligatoria · Mercancías',
    short: 'Mercancías',
    hint: 'Solo CAP de mercancías (camión C / C+E)',
    defaultPerObjective: 8,
  },
  {
    id: 's3',
    section: 'Sección 3',
    label: 'Formación obligatoria · Viajeros',
    short: 'Viajeros',
    hint: 'Solo CAP de viajeros (autobús D)',
    defaultPerObjective: 7,
  },
  {
    id: 's4',
    section: 'Sección 4',
    label: 'Formación complementaria · Mercancías',
    short: 'Complementaria mercancías',
    hint: 'Módulos M1–M6 y M9',
    defaultPerObjective: 10,
  },
  {
    id: 's5',
    section: 'Sección 5',
    label: 'Formación complementaria · Viajeros',
    short: 'Complementaria viajeros',
    hint: 'Módulos V1–V3 y V6–V8',
    defaultPerObjective: 8,
  },
  {
    id: 's45',
    section: 'Secciones 4 y 5',
    label: 'Formación complementaria común',
    short: 'Complementaria común',
    hint: 'Módulos M7V4 (educación vial) y M8V5 (tacógrafo digital)',
    defaultPerObjective: 10,
  },
];

export const OBJECTIVES: ObjectiveMeta[] = [
  // Sección 1 · Formación obligatoria común
  { file: 'Sección 1/1.1.txt', block: 's1', code: '1.1', title: 'Conocer las características de la cadena cinemática para optimizar su utilización' },
  { file: 'Sección 1/1.2.txt', block: 's1', code: '1.2', title: 'Conocer las características técnicas y el funcionamiento de los dispositivos de seguridad' },
  { file: 'Sección 1/1.3.txt', block: 's1', code: '1.3', title: 'Poder optimizar el consumo de carburante' },
  { file: 'Sección 1/1.3BIS.txt', block: 's1', code: '1.3 bis', title: 'Ser capaz de anticipar y evaluar los riesgos del tráfico y de adaptarse a ellos' },
  { file: 'Sección 1/2.1.txt', block: 's1', code: '2.1', title: 'Conocer el entorno social del transporte por carretera y su reglamentación' },
  { file: 'Sección 1/3.1.txt', block: 's1', code: '3.1', title: 'Tener conciencia de los riesgos de la carretera y los accidentes de trabajo' },
  { file: 'Sección 1/3.2.txt', block: 's1', code: '3.2', title: 'Ser capaz de prevenir la delincuencia y el tráfico de inmigrantes clandestinos' },
  { file: 'Sección 1/3.3.txt', block: 's1', code: '3.3', title: 'Ser capaz de prevenir los riesgos físicos' },
  { file: 'Sección 1/3.4.txt', block: 's1', code: '3.4', title: 'Tener conciencia de la importancia de la aptitud física y mental' },
  { file: 'Sección 1/3.5.txt', block: 's1', code: '3.5', title: 'Tener capacidad para evaluar situaciones de emergencia' },
  { file: 'Sección 1/3.6.txt', block: 's1', code: '3.6', title: 'Poder adoptar comportamientos que contribuyan a valorar la imagen de marca de una empresa' },

  // Sección 2 · Formación obligatoria Mercancías
  { file: 'Sección 2/1.4.txt', block: 's2', code: '1.4', title: 'Ser capaz de realizar una operación de carga respetando las consignas de seguridad y la buena utilización del vehículo' },
  { file: 'Sección 2/2.2.txt', block: 's2', code: '2.2', title: 'Conocer la reglamentación en materia de transporte de mercancías' },
  { file: 'Sección 2/3.7.txt', block: 's2', code: '3.7', title: 'Conocer el entorno económico del transporte por carretera de mercancías y la organización del mercado' },

  // Sección 3 · Formación obligatoria Viajeros
  { file: 'Sección 3/1.5.txt', block: 's3', code: '1.5', title: 'Poder garantizar la seguridad y la comodidad de los pasajeros' },
  { file: 'Sección 3/1.6.txt', block: 's3', code: '1.6', title: 'Ser capaz de realizar una operación de carga respetando las consignas de seguridad y la buena utilización del vehículo' },
  { file: 'Sección 3/2.3.txt', block: 's3', code: '2.3', title: 'Conocer la reglamentación relativa al transporte de viajeros' },
  { file: 'Sección 3/3.8.txt', block: 's3', code: '3.8', title: 'Conocer el entorno económico del transporte por carretera de viajeros y la organización del mercado' },

  // Sección 4 · Formación complementaria Mercancías
  { file: 'Sección 4/M1.txt', block: 's4', code: 'M1', title: 'Mercancías peligrosas: formación básica común' },
  { file: 'Sección 4/M2.txt', block: 's4', code: 'M2', title: 'Transporte en cisternas y contenedores-cisterna' },
  { file: 'Sección 4/M3.txt', block: 's4', code: 'M3', title: 'Transporte de materias y objetos explosivos' },
  { file: 'Sección 4/M4.txt', block: 's4', code: 'M4', title: 'Transporte de materias radiactivas' },
  { file: 'Sección 4/M5.txt', block: 's4', code: 'M5', title: 'Protección de los animales durante el transporte' },
  { file: 'Sección 4/M6.txt', block: 's4', code: 'M6', title: 'Sujeción de cargas' },
  { file: 'Sección 4/M9.txt', block: 's4', code: 'M9', title: 'Transporte de mercancías bajo temperatura dirigida' },

  // Sección 5 · Formación complementaria Viajeros
  { file: 'Sección 5/V1.txt', block: 's5', code: 'V1', title: 'Sensibilización sobre los derechos de los viajeros con discapacidad' },
  { file: 'Sección 5/V2.txt', block: 's5', code: 'V2', title: 'Transporte escolar y de menores' },
  { file: 'Sección 5/V3.txt', block: 's5', code: 'V3', title: 'Primeros auxilios' },
  { file: 'Sección 5/V6.txt', block: 's5', code: 'V6', title: 'Atención al cliente de transporte de viajeros' },
  { file: 'Sección 5/V7.txt', block: 's5', code: 'V7', title: 'Atención e información a los viajeros del autobús' },
  { file: 'Sección 5/V8.txt', block: 's5', code: 'V8', title: 'Protocolo de actuación para conductores ante un accidente' },

  // Secciones 4 y 5 · Formación complementaria común
  { file: 'Sección 4;5/M7V4.txt', block: 's45', code: 'M7V4', title: 'Sensibilización y educación vial' },
  { file: 'Sección 4;5/M8V5.txt', block: 's45', code: 'M8V5', title: 'Tacógrafo digital' },
];

export function blockById(id: BlockId): BlockMeta {
  return BLOCKS.find((b) => b.id === id)!;
}

export function objectivesOfBlock(id: BlockId): ObjectiveMeta[] {
  return OBJECTIVES.filter((o) => o.block === id);
}

export function objectiveByFile(file: string): ObjectiveMeta | undefined {
  return OBJECTIVES.find((o) => o.file === file);
}

export const CAP_INFO: Record<CapType, { name: string; vehicle: string; specificBlock: BlockId; short: string }> = {
  mercancias: { name: 'Mercancías', vehicle: 'Camión C / C+E', specificBlock: 's2', short: 'Mercancías' },
  viajeros: { name: 'Viajeros', vehicle: 'Autobús D', specificBlock: 's3', short: 'Viajeros' },
};

export const KIND_INFO: Record<
  ExamKind,
  { name: string; shortName: string; duration: string; pass: string; questions: number; reserve: number }
> = {
  inicial: {
    name: 'CAP inicial',
    shortName: 'CAP inicial',
    duration: '2 horas',
    pass: '50 puntos',
    questions: 100,
    reserve: 3,
  },
  ampliacion: {
    name: 'Ampliación / promoción',
    shortName: 'Ampliación',
    duration: '30 minutos',
    pass: '12,5 puntos',
    questions: 25,
    reserve: 1,
  },
};
