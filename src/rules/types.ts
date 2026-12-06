export type Region = 'continente' | 'acores' | 'madeira';
export type TableId = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII';

/** Parcela a abater: a fixed amount, or a formula of R (remuneração mensal) for the low brackets. */
export type Deduction = number | ((r: number) => number);

export type Bracket = {
  /** Inclusive upper limit of the monthly remuneration ("Até"). */
  upTo: number;
  /** Taxa marginal máxima. */
  rate: number;
  deduction: Deduction;
  /** Parcela adicional a abater por dependente. */
  perDependent: number;
};

export type WithholdingTable = { id: TableId; brackets: Bracket[] };

export type RegionRules = {
  region: Region;
  tables: Record<TableId, WithholdingTable>;
  /** n.º 5 h): marginal rate cut with this many dependents or more. */
  manyDependents: { threshold: number; rateCut: number };
  /** n.º 5 a): added to the parcela a abater per dependent with incapacidade ≥ 60 %. */
  disabledDependent: { single: number; married1: number; married2: number };
  /** n.º 5 b): added to the parcela a abater, married1 whose spouse has incapacidade ≥ 60 %. */
  disabledSpouse: number;
  /** n.º 5 f): overtime withheld at this fraction of the month's effective rate. */
  overtimeRateFactor: number;
  /** November 2026 relief of the region's own despacho. */
  novemberRelief: NovemberRelief;
};

/** November 2026 withholding relief of a region's own despacho (Continente, Açores and Madeira each have one). */
export type NovemberRelief = {
  /** Multiplies the withholding computed with the region's tables, for payments between 1 and 30 November 2026. */
  factor: number;
  /**
   * No relief when the monthly remuneration exceeds this limit: the upper limit of the penultimate bracket
   * of the table, i.e. its second-to-last `upTo`. A remuneration equal to the limit still gets the relief.
   */
  maxRemunerationByTable: Record<TableId, number>;
  /** Which withholdings the factor applies to. */
  covers: { salary: boolean; overtime: boolean; twelfths: boolean };
};
