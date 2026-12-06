import { describe, expect, it } from 'vitest';
import { parseInput, type RawInput } from './parse';

const valid: RawInput = {
  grossMonthly: '1500',
  maritalStatus: 'single',
  dependents: '2',
  workDays: '22',
  mealPerDay: '0',
  mealType: 'cash',
  region: 'continente',
  twelfthsShare: '0',
  period: 'regular',
  ssRate: '11',
};

describe('parseInput', () => {
  it('converts the SS percentage to a fraction and leaves optional fields at their defaults', () => {
    const parsed = parseInput(valid);
    expect(parsed).toMatchObject({
      ok: true,
      input: {
        ssRate: 0.11,
        twelfthsShare: 0,
        overtime: 0,
        otherIrsSs: 0,
        otherIrsOnly: 0,
        otherExempt: 0,
        disabledDependents: 0,
        disabled: false,
        spouseDisabled: false,
      },
    });
  });

  it('a present checkbox is true; empty optional money is 0', () => {
    const parsed = parseInput({ ...valid, disabled: 'on', spouseDisabled: 'on', overtime: '  ', otherExempt: '' });
    expect(parsed).toMatchObject({ ok: true, input: { disabled: true, spouseDisabled: true, overtime: 0, otherExempt: 0 } });
  });

  it('accepts twelfthsShare 0,5 and rejects values outside 0, 0.5, 1, 2', () => {
    expect(parseInput({ ...valid, twelfthsShare: '0.5' })).toMatchObject({ ok: true, input: { twelfthsShare: 0.5 } });
    expect(parseInput({ ...valid, twelfthsShare: '1.5' })).toMatchObject({ ok: false, errors: { twelfthsShare: expect.any(String) } });
  });

  it('rejects disabledDependents above the number of dependents, fractional or negative', () => {
    for (const disabledDependents of ['3', '1.5', '-1']) {
      const parsed = parseInput({ ...valid, disabledDependents });
      expect(parsed).toMatchObject({ ok: false, errors: { disabledDependents: expect.any(String) } });
    }
    expect(parseInput({ ...valid, disabledDependents: '2' })).toMatchObject({ ok: true });
  });

  it('rejects an SS rate outside 0–100 % and negative optional money', () => {
    expect(parseInput({ ...valid, ssRate: '101' })).toMatchObject({ ok: false, errors: { ssRate: expect.any(String) } });
    expect(parseInput({ ...valid, overtime: '-5' })).toMatchObject({ ok: false, errors: { overtime: expect.any(String) } });
  });

  it('rejects an unknown region or period', () => {
    const parsed = parseInput({ ...valid, region: 'lisboa', period: 'dezembro' });
    expect(parsed).toMatchObject({ ok: false, errors: { region: expect.any(String), period: expect.any(String) } });
  });
});
