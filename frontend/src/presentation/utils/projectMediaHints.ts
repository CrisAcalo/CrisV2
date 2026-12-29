const PORTRAIT_MEDIA_PREFIXES = ['/projects/menta/'];

const PORTRAIT_MEDIA_PATTERN = /(?:^|[-_/])(mobile|portrait|android|ios)(?:[-_.]|$)/i;

const SIMULATED_SENSITIVE_PREFIXES = [
  '/projects/eclipttica-crm/',
  '/projects/uniblock-cheques/',
  '/projects/uniblock-recaudaciones/',
  '/projects/uniblock-mora-riesgos/',
  '/projects/uniblock-cms-portal/',
  '/projects/examen-complexivo/',
  '/projects/menta/',
  '/projects/quant-trading/',
];

export function isLikelyPortraitProjectImage(url?: string | null): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  return (
    PORTRAIT_MEDIA_PREFIXES.some((prefix) => lower.startsWith(prefix)) ||
    PORTRAIT_MEDIA_PATTERN.test(lower)
  );
}

export function hasSimulatedSensitiveData(urls: Array<string | null | undefined>): boolean {
  return urls.some((url) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    return SIMULATED_SENSITIVE_PREFIXES.some((prefix) => lower.startsWith(prefix));
  });
}

export const SIMULATED_DATA_DISCLAIMER_SHORT =
  'Datos ficticios de simulación · Sin información real de personas ni entidades.';

export const SIMULATED_DATA_DISCLAIMER_FULL =
  'Aviso de privacidad: las capturas corresponden a entornos de prueba con datos 100 % ficticios. Ningún dato real de personas, clientes ni entidades fue expuesto ni comprometido.';
