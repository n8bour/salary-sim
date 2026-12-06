import { describe, expect, it } from 'vitest';
import { simulate, type Input } from './calc';
import { CONTINENTE_2026 } from './rules/pt-2026';
import { ACORES_2026 } from './rules/pt-acores-2026';
import { MADEIRA_2026 } from './rules/pt-madeira-2026';

const base: Input = {
  region: 'continente',
  grossMonthly: 1500,
  overtime: 0,
  otherIrsSs: 0,
  otherIrsOnly: 0,
  otherExempt: 0,
  ssRate: 0.11,
  maritalStatus: 'single',
  dependents: 0,
  disabled: false,
  spouseDisabled: false,
  disabledDependents: 0,
  mealPerDay: 0,
  mealType: 'cash',
  workDays: 22,
  twelfthsShare: 0,
  period: 'regular',
};

const run = (changes: Partial<Input>) => simulate({ ...base, ...changes }, CONTINENTE_2026);

describe('IRS withholding (Despacho 233-A/2026)', () => {
  it('single, no dependents, 1500 € → Tabela I, 1212 < R ≤ 1819: 1500 × 24,1 % − 193,33 = 168,17 €', () => {
    const r = run({});
    expect(r.table).toBe('I');
    expect(r.bracket).toEqual({ upTo: 1819, rate: 0.241, deduction: 193.33, perDependent: 21.43 });
    expect(r.irs).toBe(168.17);
    expect(r.socialSecurity).toBe(165);
    expect(r.net).toBe(1166.83);
  });

  it('married, one titular, 2 dependents, 2500 € → Tabela III: 2500 × 22,77 % − 289,47 − 2 × 42,86 = 194,06 €', () => {
    const r = run({ grossMonthly: 2500, maritalStatus: 'married1', dependents: 2 });
    expect(r.table).toBe('III');
    expect(r.irs).toBe(194.06);
    expect(r.net).toBe(2030.94);
  });

  it('3 dependents → rate cut of one point: (22,77 % − 1 pt) × 2500 − 289,47 − 3 × 42,86 = 126,20 €', () => {
    const r = run({ grossMonthly: 2500, maritalStatus: 'married1', dependents: 3 });
    expect(r.irs).toBe(126.2);
    expect(r.bracket.rate).toBeCloseTo(0.2177, 10);
  });

  it('R at the zero-withholding threshold (920 €, Tabela I) → IRS 0', () => {
    expect(run({ grossMonthly: 920 }).irs).toBe(0);
  });

  it('formula bracket with many dependents never goes negative: 1000 € single, 10 dependents → 0', () => {
    expect(run({ grossMonthly: 1000, dependents: 10 }).irs).toBe(0);
  });

  it('formula deduction is evaluated at R: 1000 € in Tabela I → 0,125 × 2,6 × (1273,85 − 1000) = 89,00125', () => {
    expect(run({ grossMonthly: 1000 }).bracket.deduction).toBeCloseTo(89.00125, 10);
  });

  it('R includes other IRS income and taxable meal, not exempt income: 1500 + 200 + 50 + (220 − 6,15 × 22 = 84,70) = 1834,70 → Tabela I 1819 < R ≤ 2119: 1834,70 × 31,1 % − 320,66 = 570,59 − 320,66 = 249,93 €', () => {
    const r = run({ otherIrsSs: 200, otherIrsOnly: 50, otherExempt: 300, mealPerDay: 10 });
    expect(r.remuneration).toBe(1834.7);
    expect(r.irs).toBe(249.93);
  });
});

describe('disabled holder (tables IV–VII)', () => {
  it.each([
    ['IV', { disabled: true, grossMonthly: 2000 }, 64.87, '2000 × 21,2 % − 359,13'],
    ['V', { disabled: true, dependents: 1, grossMonthly: 2500 }, 119.68, '2500 × 31,1 % − 614,96 − 1 × 42,86'],
    [
      'VI',
      { disabled: true, dependents: 1, maritalStatus: 'married2', grossMonthly: 2500 },
      164.84,
      '2500 × 31,1 % − 591,23 − 1 × 21,43',
    ],
    [
      'VII',
      { disabled: true, dependents: 1, maritalStatus: 'married1', grossMonthly: 3000 },
      110.83,
      '3000 × 22,77 % − 529,41 − 1 × 42,86',
    ],
  ] satisfies [string, Partial<Input>, number, string][])('Tabela %s: %j → %d € (%s)', (id, changes, irs, _formula) => {
    const r = run(changes);
    expect(r.table).toBe(id);
    expect(r.irs).toBe(irs);
  });

  it('Tabela IV, 1694 € (first bracket limit) → IRS 0', () => {
    expect(run({ disabled: true, grossMonthly: 1694 }).irs).toBe(0);
  });
});

describe('disabled dependents and spouse (n.º 5 a) and b))', () => {
  it('single, 2 dependents, 1 disabled, 2500 € → Tabela II: 2500 × 38,36 % − 487,66 − 2 × 34,29 − 84,82 = 317,94 €', () => {
    expect(run({ grossMonthly: 2500, dependents: 2, disabledDependents: 1 }).irs).toBe(317.94);
  });

  it('married two titulars, 1 dependent, disabled, 2500 € → Tabela I: 2500 × 38,36 % − 487,66 − 21,43 − 42,41 = 407,50 €', () => {
    const r = run({ grossMonthly: 2500, maritalStatus: 'married2', dependents: 1, disabledDependents: 1 });
    expect(r.irs).toBe(407.5);
  });

  it('married one titular, 2 dependents, spouse disabled, 2500 € → 194,06 − 135,71 = 58,35 €', () => {
    const r = run({ grossMonthly: 2500, maritalStatus: 'married1', dependents: 2, spouseDisabled: true });
    expect(r.irs).toBe(58.35);
  });

  it('spouse disability is ignored for married with two titulars: 2500 × 38,36 % − 487,66 = 471,34 €', () => {
    expect(run({ grossMonthly: 2500, maritalStatus: 'married2', spouseDisabled: true }).irs).toBe(471.34);
  });
});

describe('subsídio de alimentação', () => {
  it('card 12 €/day × 22 days → exempt 230,01 €, taxable 33,99 €, R 1533,99 (IRS 1533,99 × 24,1 % − 193,33 = 176,36 €, SS 168,74 €), net 1418,90 €, netCard 264 €, netBank 1154,90 €', () => {
    const r = run({ mealPerDay: 12, mealType: 'card' });
    expect(r.mealExempt).toBe(230.01);
    expect(r.mealTaxable).toBe(33.99);
    expect(r.net).toBe(1418.9);
    expect(r.netCard).toBe(264);
    expect(r.netBank).toBe(1154.9);
  });

  it('cash 6 €/day × 22 days → exempt 132 €, taxable 0 €, net 1500 + 132 − 165 − 168,17 = 1298,83 €, netCard 0 €, netBank 1298,83 €', () => {
    const r = run({ mealPerDay: 6, mealType: 'cash' });
    expect(r.mealExempt).toBe(132);
    expect(r.mealTaxable).toBe(0);
    expect(r.net).toBe(1298.83);
    expect(r.netCard).toBe(0);
    expect(r.netBank).toBe(1298.83);
  });
});

describe('overtime (n.º 5 f))', () => {
  it('1500 € + 200 € overtime → 168,17 + 200 × 50 % × 168,17 / 1500 = 168,17 + 11,21 = 179,38 €; SS on 1700 € = 187 €', () => {
    const r = run({ overtime: 200 });
    expect(r.irs).toBe(179.38);
    expect(r.gross).toBe(1700);
    expect(r.socialSecurity).toBe(187);
    expect(r.net).toBe(1333.62);
  });

  it('overtime with R = 0 → no withholding and no division by zero', () => {
    expect(run({ grossMonthly: 0, overtime: 200 }).irs).toBe(0);
  });
});

describe('other income', () => {
  it('overtime 100, other IRS+SS 200, IRS only 50 → R 1750 (1500 + 200 + 50): withholding 1750 × 24,1 % − 193,33 = 228,42 plus overtime 100 × 50 % × 228,42 / 1750 = 6,53 → 234,95 €; gross 1500 + 100 + 200 + 50 = 1850; SS base 1500 + 100 + 200 = 1800 × 11 % = 198 €; net 1850 − 198 − 234,95 = 1417,05 €', () => {
    const r = run({ overtime: 100, otherIrsSs: 200, otherIrsOnly: 50 });
    expect(r.irs).toBe(234.95);
    expect(r.gross).toBe(1850);
    expect(r.socialSecurity).toBe(198);
    expect(r.net).toBe(1417.05);
  });

  it('annual gross = 14 × 1500 + 12 × (100 + 200 + 50) = 21000 + 4200 = 25200 €', () => {
    expect(run({ overtime: 100, otherIrsSs: 200, otherIrsOnly: 50 }).annualGross).toBe(25200);
  });
});

describe('duodécimos', () => {
  it('half of one subsídio (0,5): 62,50 € paid, IRS 168,17 + 0,5 × 168,17 / 12 = 175,18 €, SS 1562,50 × 11 % = 171,88 €, net 1215,44 €', () => {
    const r = run({ twelfthsShare: 0.5 });
    expect(r.twelfths).toBe(62.5);
    expect(r.gross).toBe(1562.5);
    expect(r.irs).toBe(175.18);
    expect(r.socialSecurity).toBe(171.88);
    expect(r.net).toBe(1215.44);
  });

  it('0,5 annual: 11 × 1215,44 + November (1562,50 − 171,88 − (84,09 + 3,51) = 1303,02) + lump 1,5 × 1500 (2250 − 247,50 − 252,26 = 1750,24) = 16423,10 €', () => {
    expect(run({ twelfthsShare: 0.5 }).annualNet).toBe(16423.1);
  });

  it('both whole (2): 250 € paid, IRS 168,17 + 2 × 168,17 / 12 = 196,20 €, net 1750 − 192,50 − 196,20 = 1361,30 €, annual 11 × 1361,30 + (1750 − 192,50 − 98,11) = 16433,69 €', () => {
    const r = run({ twelfthsShare: 2 });
    expect(r.twelfths).toBe(250);
    expect(r.irs).toBe(196.2);
    expect(r.net).toBe(1361.3);
    expect(r.annualNet).toBe(16433.69);
  });

  it('no duodécimos (0): twelfths = 0 €, annual: 11 × 1166,83 + November 1250,91 (IRS 84,09) + lump 3000 − 330 − 336,34 = 16419,70 €', () => {
    const r = run({});
    expect(r.twelfths).toBe(0);
    expect(r.annualNet).toBe(16419.7);
  });
});

describe('November 2026 relief (Despacho 12523-A/2026)', () => {
  it('R = 20221 € (Tabela I limit) → relief applies: (20221 × 44,95 % − 823,40 = 8265,94) × 50 % = 4132,97 €', () => {
    const r = run({ grossMonthly: 20221, period: 'november' });
    expect(r.irs).toBe(4132.97);
    expect(r.novemberEligible).toBe(true);
    expect(r.novemberReliefApplied).toBe(true);
  });

  it('R = 20222 € (above the limit) → no relief: 20222 × 47,17 % − 1272,31 = 8266,41 €', () => {
    const r = run({ grossMonthly: 20222, period: 'november' });
    expect(r.irs).toBe(8266.41);
    expect(r.novemberEligible).toBe(false);
    expect(r.novemberReliefApplied).toBe(false);
  });

  it('regular period at 1500 € (≤ 20221 €) → eligible for November but relief not applied: IRS 168,17 €', () => {
    const r = run({});
    expect(r.irs).toBe(168.17);
    expect(r.novemberEligible).toBe(true);
    expect(r.novemberReliefApplied).toBe(false);
  });

  it('regular period at 20222 € (> 20221 €) → not eligible and relief not applied', () => {
    const r = run({ grossMonthly: 20222, period: 'regular' });
    expect(r.novemberEligible).toBe(false);
    expect(r.novemberReliefApplied).toBe(false);
  });

  it('overtime and duodécimos are halved separately: 84,09 + 11,21 × 50 % (5,61) + 7,01 × 50 % (3,51) = 93,21 €', () => {
    // Unrelieved: salary 168,17; overtime 200 × 50 % × 168,17 / 1500 = 11,21; twelfths 0,5 × 168,17 / 12 = 7,01.
    expect(run({ period: 'november', overtime: 200, twelfthsShare: 0.5 }).irs).toBe(93.21);
  });

  it('Açores (Despacho 12610-A/2026), 1500 €, Tabela I 1212 < R ≤ 1819: (1500 × 16,87 % − 149,83 = 103,22) × 50 % = 51,61 € IRS, net 1500 − 165 − 51,61 = 1283,39 €', () => {
    const r = simulate({ ...base, region: 'acores', period: 'november' }, ACORES_2026);
    expect(r.irs).toBe(51.61);
    expect(r.net).toBe(1283.39);
  });

  it('Madeira (Despacho 434/2026), 1500 €, Tabela I 1201 < R ≤ 1623: (1500 × 17,63 % − 164,31 = 100,14) × 50 % = 50,07 € IRS, net 1500 − 165 − 50,07 = 1284,93 €', () => {
    const r = simulate({ ...base, region: 'madeira', period: 'november' }, MADEIRA_2026);
    expect(r.irs).toBe(50.07);
    expect(r.net).toBe(1284.93);
  });
});

describe('employer cost', () => {
  // Meal 10 € × 22 = 220 €: exempt 6,15 × 22 = 135,30, taxable 84,70. R = 1584,70.
  const withMeal = { mealPerDay: 10, otherExempt: 50 };

  it('1500 € + meal 220 € + 50 € exempt → 1770 + 1584,70 × 23,75 % (376,37) = 2146,37 € per month', () => {
    expect(run(withMeal).employerCostMonthly).toBe(2146.37);
  });

  it('annual: 12 × 2146,37 + lump subsídios 3000 + 3000 × 23,75 % (712,50) = 29468,94 €', () => {
    expect(run(withMeal).employerCostAnnual).toBe(29468.94);
  });

  it('custom employee SS rate 9 % → SS 1500 × 9 % = 135 €, net 1500 − 135 − 168,17 (1500 × 24,1 % − 193,33 = 361,50 − 193,33) = 1196,83 €; employer rate stays 23,75 %: 1500 + 356,25 = 1856,25 €', () => {
    const r = run({ ssRate: 0.09 });
    expect(r.socialSecurity).toBe(135);
    expect(r.net).toBe(1196.83);
    expect(r.employerCostMonthly).toBe(1856.25);
  });
});
