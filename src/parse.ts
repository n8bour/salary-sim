import type { Input, MaritalStatus, MealType, Period, TwelfthsShare } from './calc';
import type { Region } from './rules/types';

export type FieldErrors = Partial<Record<keyof Input, string>>;
export type ParseResult = { ok: true; input: Input } | { ok: false; errors: FieldErrors };

/** Raw form values as produced by `FormData`: an unchecked checkbox is absent. */
export type RawInput = Partial<Record<keyof Input, string>>;

const REGIONS: readonly Region[] = ['continente', 'acores', 'madeira'];
const MARITAL: readonly MaritalStatus[] = ['single', 'married2', 'married1'];
const MEAL: readonly MealType[] = ['cash', 'card'];
const SHARES: readonly TwelfthsShare[] = [0, 0.5, 1, 2];
const PERIODS: readonly Period[] = ['regular', 'november'];
const MONEY_FIELDS = ['grossMonthly', 'mealPerDay', 'overtime', 'otherIrsSs', 'otherIrsOnly', 'otherExempt'] as const;

const toNumber = (raw: string | undefined): number => (raw?.trim() ? Number(raw) : NaN);
const toOptionalNumber = (raw: string | undefined): number => (raw?.trim() ? Number(raw) : 0);
const choose = <T extends string | number>(options: readonly T[], raw: string | undefined): T | undefined =>
  options.find((option) => String(option) === raw);

function inRange(value: number, min: number, max: number, integer: boolean): boolean {
  return Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
}

export function parseInput(raw: RawInput): ParseResult {
  const errors: FieldErrors = {};
  const money = {
    grossMonthly: toNumber(raw.grossMonthly),
    mealPerDay: toNumber(raw.mealPerDay),
    overtime: toOptionalNumber(raw.overtime),
    otherIrsSs: toOptionalNumber(raw.otherIrsSs),
    otherIrsOnly: toOptionalNumber(raw.otherIrsOnly),
    otherExempt: toOptionalNumber(raw.otherExempt),
  };
  const dependents = toNumber(raw.dependents);
  const disabledDependents = toOptionalNumber(raw.disabledDependents);
  const workDays = toNumber(raw.workDays);
  const ssPercent = toNumber(raw.ssRate);
  const region = choose(REGIONS, raw.region);
  const maritalStatus = choose(MARITAL, raw.maritalStatus);
  const mealType = choose(MEAL, raw.mealType);
  const twelfthsShare = choose(SHARES, raw.twelfthsShare);
  const period = choose(PERIODS, raw.period);

  for (const field of MONEY_FIELDS) {
    if (!inRange(money[field], 0, Infinity, false)) errors[field] = 'Indique um valor ≥ 0.';
  }
  if (!inRange(dependents, 0, 10, true)) errors.dependents = 'Número inteiro entre 0 e 10.';
  if (!inRange(disabledDependents, 0, dependents, true)) {
    errors.disabledDependents = 'Número inteiro entre 0 e o número de dependentes.';
  }
  if (!inRange(workDays, 0, 23, true)) errors.workDays = 'Número inteiro entre 0 e 23.';
  if (!inRange(ssPercent, 0, 100, false)) errors.ssRate = 'Indique uma percentagem entre 0 e 100.';
  if (!region) errors.region = 'Escolha uma opção.';
  if (!maritalStatus) errors.maritalStatus = 'Escolha uma opção.';
  if (!mealType) errors.mealType = 'Escolha uma opção.';
  if (twelfthsShare === undefined) errors.twelfthsShare = 'Escolha uma opção.';
  if (!period) errors.period = 'Escolha uma opção.';

  const incomplete = !region || !maritalStatus || !mealType || twelfthsShare === undefined || !period;
  if (incomplete || Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    input: {
      ...money,
      region,
      ssRate: ssPercent / 100,
      maritalStatus,
      dependents,
      disabled: raw.disabled !== undefined,
      spouseDisabled: raw.spouseDisabled !== undefined,
      disabledDependents,
      mealType,
      workDays,
      twelfthsShare,
      period,
    },
  };
}
