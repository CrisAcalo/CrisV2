const ACRONYMS: Record<string, string> = {
  ia: 'IA',
  pdf: 'PDF',
  crm: 'CRM',
  api: 'API',
  soap: 'SOAP',
  sap: 'SAP',
  cms: 'CMS',
  qa: 'QA',
  seps: 'SEPS',
  ig: 'Instagram',
  b2b: 'B2B',
  oauth: 'OAuth',
  ui: 'UI',
  ux: 'UX',
  csv: 'CSV',
  json: 'JSON',
};

const SPANISH_ACCENTS: Record<string, string> = {
  catalogos: 'catálogos',
  catalogo: 'catálogo',
  metricas: 'métricas',
  prospeccion: 'prospección',
  conversacion: 'conversación',
  configuracion: 'configuración',
  evaluacion: 'evaluación',
  rubrica: 'rúbrica',
  credito: 'crédito',
  auditoria: 'auditoría',
  edicion: 'edición',
  analisis: 'análisis',
  dinamico: 'dinámico',
  codigo: 'código',
  tecnica: 'técnica',
  gestion: 'gestión',
  recaudacion: 'recaudación',
  informacion: 'información',
  validacion: 'validación',
  movil: 'móvil',
  items: 'ítems',
  item: 'ítem',
};

export function formatCaptureLabel(url: string, index: number): string {
  const filename = url.split('/').pop()?.replace(/\.[a-z0-9]+$/i, '') ?? '';
  const cleaned = filename.replace(/^\d+-/, '').replace(/[-_]+/g, ' ').trim();
  if (!cleaned) return `Captura ${index + 1}`;

  const words = cleaned.split(/\s+/).map((rawWord, wordIndex) => {
    const lower = rawWord.toLowerCase();
    if (ACRONYMS[lower]) return ACRONYMS[lower];
    const normalized = SPANISH_ACCENTS[lower] ?? lower;
    if (wordIndex === 0) {
      return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    }
    return normalized;
  });

  return words.join(' ');
}
