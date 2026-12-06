import { describe, expect, it } from 'vitest';
import type { RegionRules, TableId } from './types';

/** A published rate that the despacho prints inconsistently with its own figures; the checksum expects `computed`. */
type PrintedRateException = { table: TableId; upTo: number; computed: number };

/**
 * Registers the data-entry checks of a region's tables: at every finite bracket limit the effective rate
 * (R × taxa − parcela a abater) / R, rounded to 0,1 %, equals the published "taxa efetiva" (pairs of
 * [upTo €, taxa efetiva %]), and limits strictly increase up to an open-ended last bracket.
 */
export function describeTableChecksum(
  title: string,
  rules: RegionRules,
  published: Record<TableId, [number, number][]>,
  exceptions: readonly PrintedRateException[] = [],
): void {
  const tableIds = Object.keys(published) as TableId[];

  describe(title, () => {
    it.each(tableIds)('Tabela %s: limits and effective rate at each limit match the despacho (rounded to 0,1 %%)', (id) => {
      const finite = rules.tables[id].brackets.filter((b) => Number.isFinite(b.upTo));
      const computed = finite.map((b) => {
        const deduction = typeof b.deduction === 'number' ? b.deduction : b.deduction(b.upTo);
        return [b.upTo, Math.round(((b.upTo * b.rate - deduction) / b.upTo) * 1000) / 10];
      });
      const expected = published[id].map(([upTo, rate]) => {
        const exception = exceptions.find((e) => e.table === id && e.upTo === upTo);
        return [upTo, exception?.computed ?? rate];
      });
      expect(computed).toEqual(expected);
    });

    it.each(tableIds)('Tabela %s: limits strictly increase and the last bracket is open-ended', (id) => {
      const limits = rules.tables[id].brackets.map((b) => b.upTo);
      expect(limits.slice(0, -1).every((limit, i) => limit < limits[i + 1])).toBe(true);
      expect(limits.at(-1)).toBe(Infinity);
    });
  });
}
