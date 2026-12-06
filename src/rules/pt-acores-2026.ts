import type { Bracket, Deduction, RegionRules, WithholdingTable } from './types';

/**
 * Região Autónoma dos Açores, 2026 — rendimentos do trabalho dependente (Categoria A), tabelas I–VII
 * (titulares sem e com deficiência).
 *
 * Withholding tables I–VII and their notes (n.º 5) copied from Despacho n.º 1179/2026, de 3 de fevereiro
 * (DR n.º 23/2026, Série II), in force from 1 de janeiro de 2026 and revoking Despacho n.º 8464-A/2025:
 * https://diariodarepublica.pt/dr/detalhe/despacho/1179-2026-1033397644
 * https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho-1179-2026.pdf
 * The despacho publishes the tables as images; every value was read from the DR images and cross-checked
 * against the despacho's own "Taxa efetiva mensal de retenção no limite do escalão" column (see pt-acores-2026.test.ts).
 * Despacho n.º 12610-A/2026, de 15 de outubro, only adjusts November 2026; from December the tables below apply again.
 * Pension tables VIII–XI and the n.º 6 multiplier for disabled dependents are not modelled.
 */

const bracket = (upTo: number, rate: number, deduction: Deduction, perDependent: number): Bracket => ({
  upTo,
  rate,
  deduction,
  perDependent,
});

/** Tabela I — Não casado sem dependentes ou casado dois titulares. */
const TABLE_I: WithholdingTable = {
  id: 'I',
  brackets: [
    bracket(966.0, 0, 0, 0),
    bracket(1042.0, 0.0875, (r) => 0.0875 * 2.6 * (1337.54 - r), 21.43),
    bracket(1108.0, 0.1099, (r) => 0.1099 * 1.35 * (1652.49 - r), 21.43),
    bracket(1154.0, 0.1099, 80.79, 21.43),
    bracket(1212.0, 0.1484, 125.22, 21.43),
    bracket(1819.0, 0.1687, 149.83, 21.43),
    bracket(2119.0, 0.2177, 238.97, 21.43),
    bracket(2499.0, 0.2443, 295.34, 21.43),
    bracket(3305.0, 0.2685, 355.82, 21.43),
    bracket(5547.0, 0.2779, 386.89, 21.43),
    bracket(20221.0, 0.3146, 590.47, 21.43),
    bracket(Infinity, 0.3302, 905.92, 21.43),
  ],
};

/** Tabela II — Não casado com um ou mais dependentes. */
const TABLE_II: WithholdingTable = {
  id: 'II',
  brackets: [
    bracket(966.0, 0, 0, 0),
    bracket(1042.0, 0.0875, (r) => 0.0875 * 2.6 * (1337.54 - r), 34.29),
    bracket(1108.0, 0.1099, (r) => 0.1099 * 1.35 * (1652.49 - r), 34.29),
    bracket(1154.0, 0.1099, 80.79, 34.29),
    bracket(1212.0, 0.1484, 125.22, 34.29),
    bracket(1819.0, 0.1687, 149.83, 34.29),
    bracket(2119.0, 0.2177, 238.97, 34.29),
    bracket(2499.0, 0.2443, 295.34, 34.29),
    bracket(3305.0, 0.2685, 355.82, 34.29),
    bracket(5547.0, 0.2779, 386.89, 34.29),
    bracket(20221.0, 0.3146, 590.47, 34.29),
    bracket(Infinity, 0.3302, 905.92, 34.29),
  ],
};

/** Tabela III — Casado, único titular. */
const TABLE_III: WithholdingTable = {
  id: 'III',
  brackets: [
    bracket(1226.0, 0, 0, 0),
    bracket(1267.0, 0.0728, 89.26, 42.86),
    bracket(1602.0, 0.0964, 119.17, 42.86),
    bracket(1962.0, 0.1099, 140.8, 42.86),
    bracket(2240.0, 0.1357, 191.42, 42.86),
    bracket(2900.0, 0.1594, 244.51, 42.86),
    bracket(3389.0, 0.1799, 303.96, 42.86),
    bracket(5965.0, 0.2017, 377.85, 42.86),
    bracket(20265.0, 0.271, 791.23, 42.86),
    bracket(Infinity, 0.3302, 1990.92, 42.86),
  ],
};

/** Tabela IV — Não casado ou casado dois titulares sem dependentes, pessoa com deficiência (no per-dependent column). */
const TABLE_IV: WithholdingTable = {
  id: 'IV',
  brackets: [
    bracket(2119.0, 0, 0, 0),
    bracket(2492.0, 0.2177, 464.51, 0),
    bracket(2748.0, 0.2443, 530.8, 0),
    bracket(3012.0, 0.2685, 597.31, 0),
    bracket(4883.0, 0.2779, 625.63, 0),
    bracket(20468.0, 0.3102, 783.36, 0),
    bracket(Infinity, 0.3255, 1096.53, 0),
  ],
};

/** Tabela V — Não casado, com um ou mais dependentes, pessoa com deficiência. */
const TABLE_V: WithholdingTable = {
  id: 'V',
  brackets: [
    bracket(2339.0, 0, 0, 0),
    bracket(2488.0, 0.2177, 511.64, 42.86),
    bracket(3479.0, 0.2443, 577.83, 42.86),
    bracket(3728.0, 0.2685, 662.03, 42.86),
    bracket(6687.0, 0.2779, 697.08, 42.86),
    bracket(20468.0, 0.3102, 913.08, 42.86),
    bracket(Infinity, 0.3255, 1226.25, 42.86),
  ],
};

/** Tabela VI — Casado dois titulares, com um ou mais dependentes, pessoa com deficiência. */
const TABLE_VI: WithholdingTable = {
  id: 'VI',
  brackets: [
    bracket(2143.0, 0, 0, 0),
    bracket(2790.0, 0.1687, 363.67, 21.43),
    bracket(3215.0, 0.2177, 500.38, 21.43),
    bracket(3479.0, 0.2443, 585.9, 21.43),
    bracket(5915.0, 0.2685, 670.1, 21.43),
    bracket(6687.0, 0.2779, 725.71, 21.43),
    bracket(20468.0, 0.3102, 941.71, 21.43),
    bracket(Infinity, 0.3255, 1254.88, 21.43),
  ],
};

/** Tabela VII — Casado, único titular, pessoa com deficiência. */
const TABLE_VII: WithholdingTable = {
  id: 'VII',
  brackets: [
    bracket(2897.0, 0, 0, 0),
    bracket(4503.0, 0.1594, 461.79, 42.86),
    bracket(6818.0, 0.1799, 554.11, 42.86),
    bracket(6916.0, 0.2017, 702.75, 42.86),
    bracket(20468.0, 0.2926, 1331.42, 42.86),
    bracket(Infinity, 0.3255, 2004.82, 42.86),
  ],
};

export const ACORES_2026: RegionRules = {
  region: 'acores',
  tables: { I: TABLE_I, II: TABLE_II, III: TABLE_III, IV: TABLE_IV, V: TABLE_V, VI: TABLE_VI, VII: TABLE_VII },
  /** Despacho 1179/2026, n.º 5 h): with three or more dependents the marginal rate drops one point, in tables I–VII (alíneas a) e b) do n.º 1). */
  manyDependents: { threshold: 3, rateCut: 0.01 },
  /** n.º 5 a): per dependent with incapacidade permanente ≥ 60 %: 84,82 € (não casado ou casado único titular), 42,41 € (casado dois titulares). */
  disabledDependent: { single: 84.82, married1: 84.82, married2: 42.41 },
  /** n.º 5 b): casado único titular, cônjuge sem rendimentos das categorias A ou H e com incapacidade ≥ 60 %: 135,71 €. */
  disabledSpouse: 135.71,
  /** n.º 5 f): trabalho suplementar, taxa efetiva mensal correspondente a 50 % da do mês. */
  overtimeRateFactor: 0.5,
  /**
   * November 2026 relief on rendimentos do trabalho dependente.
   *
   * Source: Despacho n.º 12610-A/2026, de 15 de outubro (Ministro de Estado e das Finanças, DR n.º 200/2026,
   * Suplemento, Série II), ao abrigo do n.º 1 do artigo 99.º-F do Código do IRS:
   * https://diariodarepublica.pt/dr/detalhe/despacho/12610-a-2026-1180906813
   * https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/despacho-12610-a-2026.pdf
   *
   * Rule: for rendimentos pagos ou colocados à disposição entre 1 e 30 de novembro de 2026 a titulares residentes na
   * Região Autónoma dos Açores (n.º 4), the withholding computed with the tables of Despacho n.º 1179/2026 is
   * multiplied by `factor`, unless the monthly remuneration exceeds the upper limit of the penultimate bracket of
   * the applicable table (n.º 3). From 1 de dezembro the unchanged tables apply again (n.º 7 e 9).
   */
  novemberRelief: {
    /** n.º 2: "aplicável apenas 50 % desse valor" of the retenção computed under Despacho n.º 1179/2026. */
    factor: 0.5,

    /**
     * n.º 3: no relief for "cujo valor mensal exceda o limite superior do penúltimo escalão das tabelas de retenção
     * na fonte aplicáveis". Per table: the second-to-last `upTo` of the Açores tables of Despacho n.º 1179/2026
     * (the row before "Superior a"). Remuneration equal to the limit still gets the relief ("exceda"). That the
     * compared value is R, the monthly remuneration used for the table lookup, is an inference: the despacho says
     * only "valor mensal".
     */
    maxRemunerationByTable: {
      I: 20221,
      II: 20221,
      III: 20265,
      IV: 20468,
      V: 20468,
      VI: 20468,
      VII: 20468,
    },

    /**
     * What the factor applies to. n.º 2 halves "o montante da retenção na fonte a efetuar" on the rendimentos paid
     * in November, and n.º 1 keeps "as demais regras" of Despacho n.º 1179/2026.
     * - salary: n.º 2.
     * - overtime: not named in the despacho; [INFERENCE] it is a "rendimento do trabalho dependente" paid in November
     *   (n.º 1 and n.º 2 of 12610-A/2026), so the factor applies to the retenção computed under the 1179/2026 tables,
     *   including the overtime rule in n.º 5 f) of that despacho.
     * - twelfths: not named in the despacho; [INFERENCE] duodécimos are "rendimentos do trabalho dependente ... pagos
     *   ou colocados à disposição entre 1 e 30 de novembro de 2026", so n.º 1 and n.º 2 apply to them too (n.º 5, on
     *   a payment including more than one remuneração, points the same way).
     * The subsídio de Natal (n.º 5) is also covered by the despacho, but the simulator assumes lump subsídios are
     * paid outside November, so it is not modelled.
     */
    covers: { salary: true, overtime: true, twelfths: true },
  },
};
