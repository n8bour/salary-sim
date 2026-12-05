import type { Input, MaritalStatus, MealType } from './calc';

export type FieldErrors = Partial<Record<keyof Input, string>>;
export type ParseResult = { ok: true; input: Input } | { ok: false; errors: FieldErrors };

/** Raw form values as produced by `FormData`: an unchecked checkbox is absent. */
export type RawInput = Partial<Record<keyof Input, string>>;

const MARITAL: readonly MaritalStatus[] = ['single', 'married2', 'married1'];
const MEAL: readonly MealType[] = ['cash', 'card'];

const toNumber = (raw: string | undefined): number => (raw?.trim() ? Number(raw) : NaN);

function inRange(value: number, min: number, max: number, integer: boolean): boolean {
  return Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
}

export function parseInput(raw: RawInput): ParseResult {
  const errors: FieldErrors = {};
  const grossMonthly = toNumber(raw.grossMonthly);
  const dependents = toNumber(raw.dependents);
  const mealPerDay = toNumber(raw.mealPerDay);
  const workDays = toNumber(raw.workDays);
  const maritalStatus = MARITAL.find((m) => m === raw.maritalStatus);
  const mealType = MEAL.find((m) => m === raw.mealType);

  if (!inRange(grossMonthly, 0, Infinity, false)) errors.grossMonthly = 'Indique um valor ≥ 0.';
  if (!inRange(dependents, 0, 10, true)) errors.dependents = 'Número inteiro entre 0 e 10.';
  if (!inRange(mealPerDay, 0, Infinity, false)) errors.mealPerDay = 'Indique um valor ≥ 0.';
  if (!inRange(workDays, 0, 23, true)) errors.workDays = 'Número inteiro entre 0 e 23.';
  if (!maritalStatus) errors.maritalStatus = 'Escolha uma opção.';
  if (!mealType) errors.mealType = 'Escolha uma opção.';

  if (!maritalStatus || !mealType || Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    input: {
      grossMonthly,
      maritalStatus,
      dependents,
      mealPerDay,
      mealType,
      workDays,
      twelfths: raw.twelfths !== undefined,
    },
  };
}
