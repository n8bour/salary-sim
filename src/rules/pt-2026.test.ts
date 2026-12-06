import { describe, expect, it } from 'vitest';
import { CONTINENTE_2026 } from './pt-2026';
import type { TableId } from './types';

/**
 * Despacho 233-A/2026, columns "Remuneração mensal (Até)" and "Taxa efetiva mensal de retenção no limite do escalão",
 * copied from the PDF. Pairs are [upTo €, taxa efetiva %] for every bracket with a finite limit.
 */
const PUBLISHED_LIMIT_RATES: Record<TableId, [number, number][]> = {
  I: [[920, 0.0], [1042, 5.3], [1108, 7.2], [1154, 7.5], [1212, 8.1], [1819, 13.5], [2119, 16.0], [2499, 18.8], [3305, 23.6], [5547, 30.1], [20221, 40.9]],
  II: [[920, 0.0], [1042, 5.3], [1108, 7.2], [1154, 7.5], [1212, 8.1], [1819, 13.5], [2119, 16.0], [2499, 18.8], [3305, 23.6], [5547, 30.1], [20221, 40.9]],
  III: [[991, 0.0], [1042, 2.2], [1108, 3.8], [1119, 3.9], [1432, 5.8], [1962, 8.5], [2240, 9.8], [2773, 12.3], [3389, 14.8], [5965, 20.8], [20265, 33.2]],
  IV: [[1694, 0.0], [2063, 3.8], [2492, 8.5], [4487, 20.2], [4753, 21.2], [6687, 26.6], [20468, 38.9]],
  V: [[1938, 0.0], [2063, 1.3], [2854, 9.6], [4504, 18.8], [6826, 25.5], [7048, 25.9], [20468, 38.4]],
  VI: [[1668, 0.0], [2068, 4.0], [2497, 7.4], [3107, 12.1], [4504, 19.2], [6826, 25.7], [7048, 26.1], [20468, 38.5]],
  VII: [[2325, 0.0], [3494, 7.6], [3761, 8.9], [6687, 17.6], [20468, 34.3]],
};

const tableIds = Object.keys(PUBLISHED_LIMIT_RATES) as TableId[];

describe('Despacho 233-A/2026 withholding tables, data entry', () => {
  it.each(tableIds)('Tabela %s: limits and effective rate at each limit match the despacho (rounded to 0,1 %%)', (id) => {
    const finite = CONTINENTE_2026.tables[id].brackets.filter((b) => Number.isFinite(b.upTo));
    const computed = finite.map((b) => {
      const deduction = typeof b.deduction === 'number' ? b.deduction : b.deduction(b.upTo);
      return [b.upTo, Math.round(((b.upTo * b.rate - deduction) / b.upTo) * 1000) / 10];
    });
    expect(computed).toEqual(PUBLISHED_LIMIT_RATES[id]);
  });

  it.each(tableIds)('Tabela %s: limits strictly increase and the last bracket is open-ended', (id) => {
    const limits = CONTINENTE_2026.tables[id].brackets.map((b) => b.upTo);
    expect(limits.slice(0, -1).every((limit, i) => limit < limits[i + 1])).toBe(true);
    expect(limits.at(-1)).toBe(Infinity);
  });
});
