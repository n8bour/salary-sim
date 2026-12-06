import { describe, expect, it } from 'vitest';
import { ACORES_2026 } from './pt-acores-2026';
import type { TableId } from './types';

/**
 * Tabela VII, row "Até 6 916,00" (AT PDF p. 10; DR image 1033398679.png) prints 9,8 % although its own figures
 * (20,17 % and parcela a abater 702,75) give (6916 × 0.2017 − 702.75) / 6916 = 10.009 %, i.e. 10,0 %. The neighbouring
 * rows agree with their printed rates, so the despacho's rate column is taken to have a printing error. The published
 * 9,8 stays in PUBLISHED_LIMIT_RATES; the checksum compares this one row against the computed rate instead.
 */
const PRINTED_RATE_INCONSISTENCY = { table: 'VII', upTo: 6916, printed: 9.8, computed: 10.0 } as const;

/**
 * Despacho 1179/2026, columns "Remuneração mensal (Até)" and "Taxa efetiva mensal de retenção no limite do escalão",
 * copied verbatim as printed in the DR (AT PDF pp. 5-14). Pairs are [upTo €, taxa efetiva %] for every bracket with a
 * finite limit. Every literal is the printed figure, including the one flagged by PRINTED_RATE_INCONSISTENCY.
 */
const PUBLISHED_LIMIT_RATES: Record<TableId, [number, number][]> = {
  I: [[966, 0.0], [1042, 2.3], [1108, 3.7], [1154, 4.0], [1212, 4.5], [1819, 8.6], [2119, 10.5], [2499, 12.6], [3305, 16.1], [5547, 20.8], [20221, 28.5]],
  II: [[966, 0.0], [1042, 2.3], [1108, 3.7], [1154, 4.0], [1212, 4.5], [1819, 8.6], [2119, 10.5], [2499, 12.6], [3305, 16.1], [5547, 20.8], [20221, 28.5]],
  III: [[1226, 0.0], [1267, 0.2], [1602, 2.2], [1962, 3.8], [2240, 5.0], [2900, 7.5], [3389, 9.0], [5965, 13.8], [20265, 23.2]],
  IV: [[2119, 0.0], [2492, 3.1], [2748, 5.1], [3012, 7.0], [4883, 15.0], [20468, 27.2]],
  V: [[2339, 0.0], [2488, 1.2], [3479, 7.8], [3728, 9.1], [6687, 17.4], [20468, 26.6]],
  VI: [[2143, 0.0], [2790, 3.8], [3215, 6.2], [3479, 7.6], [5915, 15.5], [6687, 16.9], [20468, 26.4]],
  VII: [[2897, 0.0], [4503, 5.7], [6818, 9.9], [6916, 9.8], [20468, 22.8]],
};

const tableIds = Object.keys(PUBLISHED_LIMIT_RATES) as TableId[];

describe('Despacho 1179/2026 (Açores) withholding tables, data entry', () => {
  it.each(tableIds)('Tabela %s: limits and effective rate at each limit match the despacho (rounded to 0,1 %%)', (id) => {
    const finite = ACORES_2026.tables[id].brackets.filter((b) => Number.isFinite(b.upTo));
    const computed = finite.map((b) => {
      const deduction = typeof b.deduction === 'number' ? b.deduction : b.deduction(b.upTo);
      return [b.upTo, Math.round(((b.upTo * b.rate - deduction) / b.upTo) * 1000) / 10];
    });
    const expected = PUBLISHED_LIMIT_RATES[id].map(([upTo, rate]) =>
      id === PRINTED_RATE_INCONSISTENCY.table && upTo === PRINTED_RATE_INCONSISTENCY.upTo
        ? [upTo, PRINTED_RATE_INCONSISTENCY.computed]
        : [upTo, rate],
    );
    expect(computed).toEqual(expected);
  });

  it('Tabela VII "Até 6 916,00": the printed 9,8 % is kept and differs from the computed 10,0 % (despacho printing error)', () => {
    const { table, upTo, printed, computed } = PRINTED_RATE_INCONSISTENCY;
    expect(PUBLISHED_LIMIT_RATES[table]).toContainEqual([upTo, printed]);
    expect(printed).not.toBe(computed);
  });

  it.each(tableIds)('Tabela %s: limits strictly increase and the last bracket is open-ended', (id) => {
    const limits = ACORES_2026.tables[id].brackets.map((b) => b.upTo);
    expect(limits.slice(0, -1).every((limit, i) => limit < limits[i + 1])).toBe(true);
    expect(limits.at(-1)).toBe(Infinity);
  });
});
