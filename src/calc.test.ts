import { describe, expect, it } from 'vitest';
import { irsWithholding, simulate, type Input } from './calc';
import { CONTINENTE_2026 } from './rules/pt-2026';

const { II: TABLE_II, III: TABLE_III } = CONTINENTE_2026.tables;

const base: Input = {
  grossMonthly: 1500,
  maritalStatus: 'single',
  dependents: 0,
  mealPerDay: 0,
  mealType: 'cash',
  workDays: 22,
  twelfths: false,
};

describe('IRS withholding (Despacho 233-A/2026)', () => {
  it('single, no dependents, 1500 € → Tabela I, 1212 < R ≤ 1819: 1500 × 24,1 % − 193,33 = 168,17 €', () => {
    const r = simulate(base);
    expect(r.table).toBe('I');
    expect(r.irs).toBe(168.17);
    expect(r.socialSecurity).toBe(165);
    expect(r.net).toBe(1166.83);
  });

  it('married, one titular, 2 dependents, 2500 € → Tabela III: 2500 × 22,77 % − 289,47 − 2 × 42,86 = 194,06 €', () => {
    const r = simulate({ ...base, grossMonthly: 2500, maritalStatus: 'married1', dependents: 2 });
    expect(r.table).toBe('III');
    expect(r.irs).toBe(194.06);
    expect(r.net).toBe(2030.94);
  });

  it('married, one titular, 3 dependents → one-point rate cut also applies to Tabela III: (22,77 % − 1 pt) × 2500 − 289,47 − 3 × 42,86 = 126,20 €', () => {
    expect(irsWithholding(2500, TABLE_III, 3)).toBe(126.2);
  });

  it('gross at the zero-withholding threshold → IRS 0', () => {
    expect(simulate({ ...base, grossMonthly: 920 }).irs).toBe(0);
  });

  it('formula bracket with many dependents never goes negative', () => {
    expect(irsWithholding(1000, TABLE_II, 10)).toBe(0);
  });
});

describe('subsídio de alimentação', () => {
  it('card 12 €/day × 22 days → only the excess over 10,455 €/day is taxable', () => {
    const r = simulate({ ...base, mealPerDay: 12, mealType: 'card' });
    expect(r.mealExempt).toBe(230.01);
    expect(r.mealTaxable).toBe(33.99);
  });
});

describe('duodécimos', () => {
  it('monthly net is higher, annual net matches the 14-month case within rounding', () => {
    const fourteen = simulate(base);
    const twelfths = simulate({ ...base, twelfths: true });
    expect(twelfths.net).toBeGreaterThan(fourteen.net);
    expect(Math.abs(twelfths.annualNet - fourteen.annualNet)).toBeLessThan(1);
  });
});
