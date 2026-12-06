import {
  CONTINENTE_2026,
  MEAL_EXEMPT_CARD_PER_DAY,
  MEAL_EXEMPT_CASH_PER_DAY,
  SS_EMPLOYEE_RATE,
} from './rules/pt-2026';
import type { TableId, WithholdingTable } from './rules/types';

const { I: TABLE_I, II: TABLE_II, III: TABLE_III } = CONTINENTE_2026.tables;
const { threshold: MANY_DEPENDENTS_THRESHOLD, rateCut: MANY_DEPENDENTS_RATE_CUT } = CONTINENTE_2026.manyDependents;

export type MaritalStatus = 'single' | 'married2' | 'married1';
export type MealType = 'cash' | 'card';

export type Input = {
  grossMonthly: number;
  maritalStatus: MaritalStatus;
  dependents: number;
  mealPerDay: number;
  mealType: MealType;
  workDays: number;
  /** Subsídios de férias e de Natal paid in twelfths (duodécimos). */
  twelfths: boolean;
};

export type Result = {
  table: TableId;
  /** Base salary plus duodécimos, without meal allowance. */
  gross: number;
  mealExempt: number;
  mealTaxable: number;
  socialSecurity: number;
  irs: number;
  net: number;
  annualNet: number;
  /** IRS over the IRS-taxable monthly income. */
  effectiveIrsRate: number;
};

const SUBSIDIES_PER_YEAR = 2;
const MONTHS = 12;

/** Round half-up to cents; inputs here are never negative. */
export const roundCents = (value: number): number => Math.round(value * 100 + 1e-6) / 100;

export function pickTable({ maritalStatus, dependents }: Input): WithholdingTable {
  if (maritalStatus === 'married1') return TABLE_III;
  if (maritalStatus === 'single' && dependents > 0) return TABLE_II;
  return TABLE_I;
}

export function mealSplit({ mealPerDay, mealType, workDays }: Input): { exempt: number; taxable: number } {
  const limit = mealType === 'card' ? MEAL_EXEMPT_CARD_PER_DAY : MEAL_EXEMPT_CASH_PER_DAY;
  const total = roundCents(mealPerDay * workDays);
  const exempt = Math.min(total, roundCents(limit * workDays));
  return { exempt, taxable: roundCents(total - exempt) };
}

export const socialSecurity = (base: number): number => roundCents(base * SS_EMPLOYEE_RATE);

/**
 * Despacho 233-A/2026, n.º 3 a): R × taxa − parcela a abater − parcela por dependente × n.º dependentes, never below zero.
 * n.º 5 h): with three or more dependents the marginal rate drops one point.
 */
export function irsWithholding(remuneration: number, table: WithholdingTable, dependents: number): number {
  const bracket = table.brackets.find((b) => remuneration <= b.upTo)!;
  const cut = dependents >= MANY_DEPENDENTS_THRESHOLD ? MANY_DEPENDENTS_RATE_CUT : 0;
  const deduction = typeof bracket.deduction === 'number' ? bracket.deduction : bracket.deduction(remuneration);
  const tax = remuneration * (bracket.rate - cut) - deduction - dependents * bracket.perDependent;
  return roundCents(Math.max(0, tax));
}

/**
 * Withholding for one month's payslip. With duodécimos, each monthly payment also withholds 1/12 of the
 * tax on each subsidy. This split is a modelling assumption, not checked against the CIRS.
 */
export function monthlyIrs(input: Input, table: WithholdingTable, mealTaxable: number): number {
  const regular = irsWithholding(input.grossMonthly + mealTaxable, table, input.dependents);
  if (!input.twelfths) return regular;
  const subsidyIrs = irsWithholding(input.grossMonthly, table, input.dependents);
  return regular + SUBSIDIES_PER_YEAR * roundCents(subsidyIrs / MONTHS);
}

/** Net of the two subsídios paid as lump sums, outside the monthly payslips. Zero when paid in twelfths. */
export function lumpSubsidiesNet(input: Input, table: WithholdingTable): number {
  if (input.twelfths) return 0;
  const subsidyIrs = irsWithholding(input.grossMonthly, table, input.dependents);
  return SUBSIDIES_PER_YEAR * (input.grossMonthly - socialSecurity(input.grossMonthly) - subsidyIrs);
}

export function simulate(input: Input): Result {
  const table = pickTable(input);
  const meal = mealSplit(input);
  const twelfthsAmount = input.twelfths ? roundCents((input.grossMonthly * SUBSIDIES_PER_YEAR) / MONTHS) : 0;
  const gross = input.grossMonthly + twelfthsAmount;
  const ss = socialSecurity(gross + meal.taxable);
  const irs = monthlyIrs(input, table, meal.taxable);
  const net = roundCents(gross + meal.exempt + meal.taxable - ss - irs);

  return {
    table: table.id,
    gross,
    mealExempt: meal.exempt,
    mealTaxable: meal.taxable,
    socialSecurity: ss,
    irs,
    net,
    annualNet: roundCents(MONTHS * net + lumpSubsidiesNet(input, table)),
    effectiveIrsRate: irs / (gross + meal.taxable || 1),
  };
}
