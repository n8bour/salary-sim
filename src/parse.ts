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

const toNumber = (raw: string | undefined): number => {
  const trimmed = raw?.trim();
  return trimmed ? Number(trimmed.replace(',', '.')) : NaN;
};
const toOptionalNumber = (raw: string | undefined): number => {
  const trimmed = raw?.trim();
  return trimmed ? Number(trimmed.replace(',', '.')) : 0;
};
const choose = <T extends string | number>(options: readonly T[], raw: string | undefined): T | undefined =>
  options.find((option) => String(option) === raw);

function inRange(value: number, min: number, max: number, integer: boolean): boolean {
  return Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
}

const CHOICE_FIELDS = ['region', 'maritalStatus', 'mealType', 'twelfthsShare', 'period'] as const;
const CHOICE_ERROR = 'Escolha uma opção.';

type Choices = {
  region: Region;
  maritalStatus: MaritalStatus;
  mealType: MealType;
  twelfthsShare: TwelfthsShare;
  period: Period;
};
type Money = Pick<Input, (typeof MONEY_FIELDS)[number]>;
type Counts = Pick<Input, 'dependents' | 'disabledDependents' | 'workDays'>;

function check(errors: FieldErrors, field: keyof Input, valid: boolean, message: string): void {
  if (!valid) errors[field] = message;
}

function parseMoney(raw: RawInput, errors: FieldErrors): Money {
  const money = {
    grossMonthly: toNumber(raw.grossMonthly),
    mealPerDay: toOptionalNumber(raw.mealPerDay),
    overtime: toOptionalNumber(raw.overtime),
    otherIrsSs: toOptionalNumber(raw.otherIrsSs),
    otherIrsOnly: toOptionalNumber(raw.otherIrsOnly),
    otherExempt: toOptionalNumber(raw.otherExempt),
  };
  for (const field of MONEY_FIELDS) check(errors, field, inRange(money[field], 0, Infinity, false), 'Indique um valor ≥ 0.');
  return money;
}

function parseCounts(raw: RawInput, errors: FieldErrors): Counts {
  const counts = {
    dependents: toNumber(raw.dependents),
    disabledDependents: toOptionalNumber(raw.disabledDependents),
    workDays: toNumber(raw.workDays),
  };
  check(errors, 'dependents', inRange(counts.dependents, 0, 10, true), 'Número inteiro entre 0 e 10.');
  check(errors, 'workDays', inRange(counts.workDays, 0, 23, true), 'Número inteiro entre 0 e 23.');
  check(
    errors,
    'disabledDependents',
    inRange(counts.disabledDependents, 0, counts.dependents, true),
    'Número inteiro entre 0 e o número de dependentes.',
  );
  return counts;
}

/** The employee SS rate as a fraction, from the percentage typed in. */
function parseSsRate(raw: RawInput, errors: FieldErrors): number {
  const percent = toNumber(raw.ssRate);
  check(errors, 'ssRate', inRange(percent, 0, 100, false), 'Indique uma percentagem entre 0 e 100.');
  return percent / 100;
}

const isComplete = (picked: { [K in keyof Choices]: Choices[K] | undefined }): picked is Choices =>
  Object.values(picked).every((value) => value !== undefined);

/** The select fields; undefined when any of them holds none of its options. */
function parseChoices(raw: RawInput, errors: FieldErrors): Choices | undefined {
  const picked = {
    region: choose(REGIONS, raw.region),
    maritalStatus: choose(MARITAL, raw.maritalStatus),
    mealType: choose(MEAL, raw.mealType),
    twelfthsShare: choose(SHARES, raw.twelfthsShare),
    period: choose(PERIODS, raw.period),
  };
  for (const field of CHOICE_FIELDS) check(errors, field, picked[field] !== undefined, CHOICE_ERROR);
  return isComplete(picked) ? picked : undefined;
}

export function parseInput(raw: RawInput): ParseResult {
  const errors: FieldErrors = {};
  const money = parseMoney(raw, errors);
  const counts = parseCounts(raw, errors);
  const ssRate = parseSsRate(raw, errors);
  const choices = parseChoices(raw, errors);

  if (!choices || Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    input: {
      ...money,
      ...counts,
      ...choices,
      ssRate,
      disabled: raw.disabled !== undefined,
      spouseDisabled: raw.spouseDisabled !== undefined,
    },
  };
}
