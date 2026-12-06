import type { Bracket, Deduction, WithholdingTable } from './types';

export const bracket = (upTo: number, rate: number, deduction: Deduction, perDependent: number): Bracket => ({
  upTo,
  rate,
  deduction,
  perDependent,
});

/** The upper limit of the table's penultimate bracket: the second-to-last `upTo`, i.e. the row before "Superior a". */
export const penultimateLimit = (table: WithholdingTable): number => table.brackets[table.brackets.length - 2].upTo;
