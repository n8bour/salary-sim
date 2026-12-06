import { describe, expect, it } from 'vitest';
import { MADEIRA_2026 } from './pt-madeira-2026';
import type { TableId } from './types';

/**
 * Despacho n.º 19/2026 (JORAM n.º 13, 4.º Suplemento), as republished by the Declaração de Retificação n.º 10/2026,
 * columns "Remuneração mensal (Até)" and "Taxa efetiva mensal de retenção no limite do escalão", copied from the PDF.
 * Pairs are [upTo €, taxa efetiva %] for every bracket with a finite limit.
 */
const PUBLISHED_LIMIT_RATES: Record<TableId, [number, number][]> = {
  I: [[980, 0.0], [1028, 1.5], [1099, 3.2], [1201, 3.9], [1623, 7.5], [2332, 12.0], [3203, 14.8], [3614, 16.3], [6585, 21.5], [6954, 21.8], [21411, 26.8]],
  II: [[980, 0.0], [1028, 1.5], [1099, 3.2], [1201, 3.9], [1623, 7.5], [2332, 12.0], [3203, 14.8], [3614, 16.3], [6585, 21.5], [6954, 21.8], [21411, 26.8]],
  III: [[997, 0.0], [1099, 1.0], [1141, 1.3], [1857, 4.8], [2485, 6.3], [3331, 7.9], [3895, 8.8], [6673, 11.7], [6878, 12.1], [21411, 20.8]],
  IV: [[2053, 0.0], [2591, 3.1], [3622, 7.5], [4668, 11.0], [7066, 16.1], [7168, 16.3], [21625, 25.8]],
  V: [[2345, 0.0], [2591, 1.3], [3622, 6.2], [4668, 10.0], [7066, 15.5], [7168, 15.6], [21625, 25.6]],
  VI: [[2019, 0.0], [2528, 3.2], [3049, 5.6], [4272, 9.1], [5734, 12.6], [7066, 15.1], [7550, 15.9], [21625, 25.5]],
  VII: [[3061, 0.0], [4668, 3.0], [7066, 6.5], [7168, 6.8], [21625, 21.0]],
};

const tableIds = Object.keys(PUBLISHED_LIMIT_RATES) as TableId[];

describe('Madeira Despacho 19/2026 withholding tables, data entry', () => {
  it.each(tableIds)('Tabela %s: limits and effective rate at each limit match the despacho (rounded to 0,1 %%)', (id) => {
    const finite = MADEIRA_2026.tables[id].brackets.filter((b) => Number.isFinite(b.upTo));
    const computed = finite.map((b) => {
      const deduction = typeof b.deduction === 'number' ? b.deduction : b.deduction(b.upTo);
      return [b.upTo, Math.round(((b.upTo * b.rate - deduction) / b.upTo) * 1000) / 10];
    });
    expect(computed).toEqual(PUBLISHED_LIMIT_RATES[id]);
  });

  it.each(tableIds)('Tabela %s: limits strictly increase and the last bracket is open-ended', (id) => {
    const limits = MADEIRA_2026.tables[id].brackets.map((b) => b.upTo);
    expect(limits.slice(0, -1).every((limit, i) => limit < limits[i + 1])).toBe(true);
    expect(limits.at(-1)).toBe(Infinity);
  });
});
