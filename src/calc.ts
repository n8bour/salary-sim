import { MEAL_EXEMPT_CARD_PER_DAY, MEAL_EXEMPT_CASH_PER_DAY, SS_EMPLOYER_RATE } from './rules/pt-2026';
import { penultimateLimit } from './rules/table';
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
  /** Monthly duodécimos paid. */
  twelfths: number;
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
  /** Meal allowance paid on meal card (exempt + taxable), 0 when paid in cash. */
  netCard: number;
  /** Monthly net transferred to bank (net − netCard). */
  netBank: number;
  /** Whether R is within the penultimate-bracket limit for the November relief. */
  novemberEligible: boolean;
  /** Whether the November relief was applied in this period. */
  novemberReliefApplied: boolean;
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

type IrsComponents = { regular: number; overtime: number; subsidy: number; twelfths: number };

/**
 * Monthly IRS pieces. Each subsídio's withholding is computed on the base alone with the same table, and
 * duodécimos withhold twelfthsShare/12 of it per month. This split is a modelling assumption, not checked
 * against the CIRS.
 */
function irsComponents(r: number, table: WithholdingTable, input: Input, rules: RegionRules): IrsComponents {
  const regular = withholding(r, table, input, rules);
  const overtime = r > 0 ? roundCents((input.overtime * rules.overtimeRateFactor * regular) / r) : 0;
  const subsidy = withholding(input.grossMonthly, table, input, rules);
  const twelfths = roundCents((input.twelfthsShare * subsidy) / MONTHS);
  return { regular, overtime, subsidy, twelfths };
}

/** IRS withheld in a month; in November each region's relief applies to the parts it covers. */
function monthIrs(c: IrsComponents, november: boolean, eligible: boolean, rules: RegionRules): number {
  const { covers, factor } = rules.novemberRelief;
  const relieved = (amount: number, covered: boolean): number =>
    november && eligible && covered ? roundCents(amount * factor) : amount;
  return roundCents(
    relieved(c.regular, covers.salary) + relieved(c.overtime, covers.overtime) + relieved(c.twelfths, covers.twelfths),
  );
}

/** The subsídios not paid in duodécimos: paid once, in lump sums. */
function lumpSubsidies(input: Input, subsidyIrs: number): { gross: number; net: number } {
  const share = SUBSIDIES_PER_YEAR - input.twelfthsShare;
  const gross = roundCents(share * input.grossMonthly);
  const net = roundCents(gross - roundCents(gross * input.ssRate) - roundCents(share * subsidyIrs));
  return { gross, net };
}

function annualGross({ grossMonthly, overtime, otherIrsSs, otherIrsOnly }: Input): number {
  return roundCents(
    (MONTHS + SUBSIDIES_PER_YEAR) * grossMonthly + MONTHS * (overtime + otherIrsSs + otherIrsOnly),
  );
}

type Meal = ReturnType<typeof mealSplit>;
type MonthlyPay = { twelfths: number; gross: number; ssBase: number; ss: number; paid: number };

/** The month's pay: gross with duodécimos, the SS base and contribution, and everything paid out before IRS and SS. */
function monthlyPay(input: Input, meal: Meal): MonthlyPay {
  const twelfths = roundCents((input.twelfthsShare * input.grossMonthly) / MONTHS);
  const gross = roundCents(input.grossMonthly + twelfths + input.overtime + input.otherIrsSs + input.otherIrsOnly);
  const ssBase = roundCents(gross - input.otherIrsOnly + meal.taxable);
  const ss = roundCents(ssBase * input.ssRate);
  const paid = roundCents(gross + meal.exempt + meal.taxable + input.otherExempt);
  return { twelfths, gross, ssBase, ss, paid };
}

/** Monthly cost to the employer, and for the year: twelve months plus the lump subsídios with their SS. */
function employerCost(pay: MonthlyPay, lumpGross: number): { monthly: number; annual: number } {
  const monthly = roundCents(pay.paid + roundCents(pay.ssBase * SS_EMPLOYER_RATE));
  const annual = roundCents(MONTHS * monthly + lumpGross + roundCents(lumpGross * SS_EMPLOYER_RATE));
  return { monthly, annual };
}

export function simulate(input: Input, rules: RegionRules): Result {
  const table = rules.tables[tableId(input)];
  const meal = mealSplit(input);
  const r = roundCents(input.grossMonthly + input.otherIrsSs + input.otherIrsOnly + meal.taxable);
  // Each region's November despacho n.º 3: no relief when the "valor mensal" exceeds ("exceda") the penultimate-bracket
  // limit, so R equal to the limit still gets it. [INFERENCE] The compared value is R; the despachos say only "valor mensal".
  const eligible = r <= penultimateLimit(table);
  const irsParts = irsComponents(r, table, input, rules);
  const pay = monthlyPay(input, meal);
  const lump = lumpSubsidies(input, irsParts.subsidy);
  const cost = employerCost(pay, lump.gross);

  const monthIrsFor = (november: boolean): number => monthIrs(irsParts, november, eligible, rules);
  const monthNet = (november: boolean): number => roundCents(pay.paid - pay.ss - monthIrsFor(november));
  const irs = monthIrsFor(input.period === 'november');
  const net = monthNet(input.period === 'november');
  const netCard = input.mealType === 'card' ? roundCents(meal.exempt + meal.taxable) : 0;
  const netBank = roundCents(net - netCard);

  return {
    table: table.id,
    bracket: bracketAt(r, table, input.dependents, rules),
    remuneration: r,
    twelfths: pay.twelfths,
    gross: pay.gross,
    mealExempt: meal.exempt,
    mealTaxable: meal.taxable,
    exempt: input.otherExempt,
    socialSecurity: pay.ss,
    irs,
    net,
    netCard,
    netBank,
    novemberEligible: eligible,
    novemberReliefApplied: input.period === 'november' && eligible,
    annualGross: annualGross(input),
    annualNet: roundCents((MONTHS - 1) * monthNet(false) + monthNet(true) + lump.net),
    employerCostMonthly: cost.monthly,
    employerCostAnnual: cost.annual,
    effectiveIrsRate: irs / (pay.gross + meal.taxable || 1),
  };
}
