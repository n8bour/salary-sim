import { ACORES_2026 } from './pt-acores-2026';
import { CONTINENTE_2026 } from './pt-2026';
import { MADEIRA_2026 } from './pt-madeira-2026';
import type { Region, RegionRules } from './types';

export const RULES: Record<Region, RegionRules> = {
  continente: CONTINENTE_2026,
  acores: ACORES_2026,
  madeira: MADEIRA_2026,
};
