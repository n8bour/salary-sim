import { NOVEMBER_2026_RELIEF } from './rules/pt-2026-november';
import { MEAL_EXEMPT_CARD_PER_DAY, MEAL_EXEMPT_CASH_PER_DAY, SS_EMPLOYER_RATE } from './rules/pt-2026';
import type { Region, RegionRules, TableId, WithholdingTable } from './rules/types';

export type MaritalStatus = 'single' | 'married2' | 'married1';
export type MealType = 'cash' | 'card';
/** Subsídios' worth paid in duodécimos: none, half of one, one whole (or half of both), both whole. */
export type TwelfthsShare = 0 | 0.5 | 1 | 2;
export type Period = 'regular' | 'november';

export type Input = {
  region: Region;
  /** Vencimento base. */
  grossMonthly: number;
  /** Retribuição por trabalho suplementar, per month. */
  overtime: number;
  /** Outros rendimentos sujeitos a IRS e SS, per month. */
  otherIrsSs: number;
  /** Outros rendimentos sujeitos só a IRS, per month. */
  otherIrsOnly: number;
  /** Rendimentos isentos, per month. */
  otherExempt: number;
  /** Employee Segurança Social rate as a fraction (0.11). */
  ssRate: number;
  maritalStatus: MaritalStatus;
  dependents: number;
  /** Titular com incapacidade ≥ 60 %. */
  disabled: boolean;
  /** Only applied for married1. */
  spouseDisabled: boolean;
  /** Dependents with incapacidade ≥ 60 %, 0..dependents. */
  disabledDependents: number;
  mealPerDay: number;
  mealType: MealType;
  workDays: number;
  twelfthsShare: TwelfthsShare;
  period: Period;
};

export type Result = {
  table: TableId;
  /** Line used for R; deduction evaluated at R; rate after the many-dependents cut. */
  bracket: { upTo: number; rate: number; deduction: number; perDependent: number };
  /** R: monthly remuneration used for the table lookup. */
  remuneration: number;
  /** Base + duodécimos + overtime + otherIrsSs + otherIrsOnly. */
  gross: number;
  mealExempt: number;
  mealTaxable: number;
  /** otherExempt. */
  exempt: number;
  socialSecurity: number;
  /** All IRS withheld this month: regular + duodécimos + overtime, after the November relief. */
  irs: number;
  net: number;
  /** 14 × base + 12 × (overtime + otherIrsSs + otherIrsOnly). */
  annualGross: number;
  annualNet: number;
  employerCostMonthly: number;
  employerCostAnnual: number;
  /** irs / (gross + mealTaxable). */
  effectiveIrsRate: number;
};

const SUBSIDIES_PER_YEAR = 2;
const MONTHS = 12;
const NOVEMBER_RELIEF_REGIONS: readonly Region[] = NOVEMBER_2026_RELIEF.regions;

/** Round half-up to cents; inputs here are never negative. */
const roundCents = (value: number): number => Math.round(value * 100 + 1e-6) / 100;

/** Despacho 233-A/2026 n.º 1: table by marital status, dependents and disability of the titular. */
function tableId({ maritalStatus, dependents, disabled }: Input): TableId {
  if (maritalStatus === 'married1') return disabled ? 'VII' : 'III';
  if (maritalStatus === 'single' && dependents > 0) return disabled ? 'V' : 'II';
  if (disabled && dependents > 0) return 'VI';
  return disabled ? 'IV' : 'I';
}

function mealSplit({ mealPerDay, mealType, workDays }: Input): { exempt: number; taxable: number } {
  const limit = mealType === 'card' ? MEAL_EXEMPT_CARD_PER_DAY : MEAL_EXEMPT_CASH_PER_DAY;
  const total = roundCents(mealPerDay * workDays);
  const exempt = Math.min(total, roundCents(limit * workDays));
  return { exempt, taxable: roundCents(total - exempt) };
}

/** The table line for remuneration `r`. n.º 5 h): with enough dependents the marginal rate drops. */
function bracketAt(r: number, table: WithholdingTable, dependents: number, rules: RegionRules): Result['bracket'] {
  const line = table.brackets.find((b) => r <= b.upTo)!;
  const cut = dependents >= rules.manyDependents.threshold ? rules.manyDependents.rateCut : 0;
  const deduction = typeof line.deduction === 'number' ? line.deduction : line.deduction(r);
  return { upTo: line.upTo, rate: Math.max(0, line.rate - cut), deduction, perDependent: line.perDependent };
}

/**
 * Despacho 233-A/2026 n.º 3 a): R × taxa − parcela a abater − parcela por dependente × dependentes, minus the
 * n.º 5 a) (dependents) and b) (spouse) extras, never below zero.
 */
function withholding(r: number, table: WithholdingTable, input: Input, rules: RegionRules): number {
  const line = bracketAt(r, table, input.dependents, rules);
  const spouse = input.maritalStatus === 'married1' && input.spouseDisabled ? rules.disabledSpouse : 0;
  const extras =
    input.dependents * line.perDependent +
    input.disabledDependents * rules.disabledDependent[input.maritalStatus] +
    spouse;
  return roundCents(Math.max(0, r * line.rate - line.deduction - extras));
}

/** Despacho 12523-A/2026 n.º 3 and 4: region covered and R not above the table's penultimate-bracket limit. */
const reliefApplies = (r: number, table: TableId, rules: RegionRules): boolean =>
  NOVEMBER_RELIEF_REGIONS.includes(rules.region) && r <= NOVEMBER_2026_RELIEF.maxRemunerationByTable[table];

export function simulate(input: Input, rules: RegionRules): Result {
  const table = rules.tables[tableId(input)];
  const meal = mealSplit(input);
  const r = roundCents(input.grossMonthly + input.otherIrsSs + input.otherIrsOnly + meal.taxable);
  const eligible = reliefApplies(r, table.id, rules);

  const regularIrs = withholding(r, table, input, rules);
  const overtimeIrs = r > 0 ? roundCents((input.overtime * rules.overtimeRateFactor * regularIrs) / r) : 0;
  // A4: each subsídio is taxed on the base alone.
  const subsidyIrs = withholding(input.grossMonthly, table, input, rules);
  const twelfths = roundCents((input.twelfthsShare * input.grossMonthly) / MONTHS);
  const twelfthsIrs = roundCents((input.twelfthsShare * subsidyIrs) / MONTHS);

  const gross = roundCents(input.grossMonthly + twelfths + input.overtime + input.otherIrsSs + input.otherIrsOnly);
  const ssBase = roundCents(gross - input.otherIrsOnly + meal.taxable);
  const ss = roundCents(ssBase * input.ssRate);
  const paid = roundCents(gross + meal.exempt + meal.taxable + input.otherExempt);

  const { covers, factor } = NOVEMBER_2026_RELIEF;
  const relieved = (amount: number, covered: boolean, november: boolean): number =>
    november && eligible && covered ? roundCents(amount * factor) : amount;
  const monthIrs = (november: boolean): number =>
    roundCents(
      relieved(regularIrs, covers.salary, november) +
        relieved(overtimeIrs, covers.overtime, november) +
        relieved(twelfthsIrs, covers.twelfths, november),
    );
  const monthNet = (november: boolean): number => roundCents(paid - ss - monthIrs(november));

  const lumpShare = SUBSIDIES_PER_YEAR - input.twelfthsShare;
  const lumpGross = roundCents(lumpShare * input.grossMonthly);
  const lumpNet = roundCents(lumpGross - roundCents(lumpGross * input.ssRate) - roundCents(lumpShare * subsidyIrs));

  const november = input.period === 'november';
  const irs = monthIrs(november);
  const employerCostMonthly = roundCents(paid + roundCents(ssBase * SS_EMPLOYER_RATE));

  return {
    table: table.id,
    bracket: bracketAt(r, table, input.dependents, rules),
    remuneration: r,
    gross,
    mealExempt: meal.exempt,
    mealTaxable: meal.taxable,
    exempt: input.otherExempt,
    socialSecurity: ss,
    irs,
    net: monthNet(november),
    annualGross: roundCents(
      (MONTHS + SUBSIDIES_PER_YEAR) * input.grossMonthly +
        MONTHS * (input.overtime + input.otherIrsSs + input.otherIrsOnly),
    ),
    annualNet: roundCents((MONTHS - 1) * monthNet(false) + monthNet(true) + lumpNet),
    employerCostMonthly,
    employerCostAnnual: roundCents(
      MONTHS * employerCostMonthly + lumpGross + roundCents(lumpGross * SS_EMPLOYER_RATE),
    ),
    effectiveIrsRate: irs / (gross + meal.taxable || 1),
  };
}
