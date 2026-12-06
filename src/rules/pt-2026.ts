import type { Bracket, Deduction, RegionRules, WithholdingTable } from './types';

/**
 * Portugal, Continente, 2026 — rendimentos do trabalho dependente (Categoria A), tabelas I–VII
 * (titulares sem e com deficiência).
 *
 * Withholding tables I–VII and their notes (n.º 5) copied from Despacho n.º 233-A/2026, de 6 de janeiro
 * (DR n.º 3/2026, Suplemento, Série II), as published by the AT:
 * https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho-233-A-2026.pdf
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
    bracket(920.0, 0, 0, 0),
    bracket(1042.0, 0.125, (r) => 0.125 * 2.6 * (1273.85 - r), 21.43),
    bracket(1108.0, 0.157, (r) => 0.157 * 1.35 * (1554.83 - r), 21.43),
    bracket(1154.0, 0.157, 94.71, 21.43),
    bracket(1212.0, 0.212, 158.18, 21.43),
    bracket(1819.0, 0.241, 193.33, 21.43),
    bracket(2119.0, 0.311, 320.66, 21.43),
    bracket(2499.0, 0.349, 401.19, 21.43),
    bracket(3305.0, 0.3836, 487.66, 21.43),
    bracket(5547.0, 0.3969, 531.62, 21.43),
    bracket(20221.0, 0.4495, 823.4, 21.43),
    bracket(Infinity, 0.4717, 1272.31, 21.43),
  ],
};

/** Tabela II — Não casado com um ou mais dependentes. */
const TABLE_II: WithholdingTable = {
  id: 'II',
  brackets: [
    bracket(920.0, 0, 0, 0),
    bracket(1042.0, 0.125, (r) => 0.125 * 2.6 * (1273.85 - r), 34.29),
    bracket(1108.0, 0.157, (r) => 0.157 * 1.35 * (1554.83 - r), 34.29),
    bracket(1154.0, 0.157, 94.71, 34.29),
    bracket(1212.0, 0.212, 158.18, 34.29),
    bracket(1819.0, 0.241, 193.33, 34.29),
    bracket(2119.0, 0.311, 320.66, 34.29),
    bracket(2499.0, 0.349, 401.19, 34.29),
    bracket(3305.0, 0.3836, 487.66, 34.29),
    bracket(5547.0, 0.3969, 531.62, 34.29),
    bracket(20221.0, 0.4495, 823.4, 34.29),
    bracket(Infinity, 0.4717, 1272.31, 34.29),
  ],
};

/** Tabela III — Casado, único titular. */
const TABLE_III: WithholdingTable = {
  id: 'III',
  brackets: [
    bracket(991.0, 0, 0, 0),
    bracket(1042.0, 0.125, (r) => 0.125 * 2.6 * (1372.15 - r), 42.86),
    bracket(1108.0, 0.125, (r) => 0.125 * 1.35 * (1677.85 - r), 42.86),
    bracket(1119.0, 0.125, 96.17, 42.86),
    bracket(1432.0, 0.1272, 98.64, 42.86),
    bracket(1962.0, 0.157, 141.32, 42.86),
    bracket(2240.0, 0.1938, 213.53, 42.86),
    bracket(2773.0, 0.2277, 289.47, 42.86),
    bracket(3389.0, 0.257, 370.72, 42.86),
    bracket(5965.0, 0.2881, 476.12, 42.86),
    bracket(20265.0, 0.3843, 1049.96, 42.86),
    bracket(Infinity, 0.4717, 2821.13, 42.86),
  ],
};

/** Tabela IV — Não casado ou casado dois titulares sem dependentes, pessoa com deficiência (no per-dependent column). */
const TABLE_IV: WithholdingTable = {
  id: 'IV',
  brackets: [
    bracket(1694.0, 0, 0, 0),
    bracket(2063.0, 0.212, 359.13, 0),
    bracket(2492.0, 0.311, 563.37, 0),
    bracket(4487.0, 0.349, 658.07, 0),
    bracket(4753.0, 0.3836, 813.33, 0),
    bracket(6687.0, 0.3969, 876.55, 0),
    bracket(20468.0, 0.4495, 1228.29, 0),
    bracket(Infinity, 0.4717, 1682.68, 0),
  ],
};

/** Tabela V — Não casado, com um ou mais dependentes, pessoa com deficiência. */
const TABLE_V: WithholdingTable = {
  id: 'V',
  brackets: [
    bracket(1938.0, 0, 0, 0),
    bracket(2063.0, 0.2132, 413.19, 42.86),
    bracket(2854.0, 0.311, 614.96, 42.86),
    bracket(4504.0, 0.349, 723.42, 42.86),
    bracket(6826.0, 0.3836, 879.26, 42.86),
    bracket(7048.0, 0.3969, 970.05, 42.86),
    bracket(20468.0, 0.4495, 1340.78, 42.86),
    bracket(Infinity, 0.4717, 1795.17, 42.86),
  ],
};

/** Tabela VI — Casado dois titulares, com um ou mais dependentes, pessoa com deficiência. */
const TABLE_VI: WithholdingTable = {
  id: 'VI',
  brackets: [
    bracket(1668.0, 0, 0, 0),
    bracket(2068.0, 0.2049, 341.78, 21.43),
    bracket(2497.0, 0.241, 416.44, 21.43),
    bracket(3107.0, 0.311, 591.23, 21.43),
    bracket(4504.0, 0.349, 709.3, 21.43),
    bracket(6826.0, 0.3836, 865.14, 21.43),
    bracket(7048.0, 0.3969, 955.93, 21.43),
    bracket(20468.0, 0.4495, 1326.66, 21.43),
    bracket(Infinity, 0.4717, 1781.05, 21.43),
  ],
};

/** Tabela VII — Casado, único titular, pessoa com deficiência. */
const TABLE_VII: WithholdingTable = {
  id: 'VII',
  brackets: [
    bracket(2325.0, 0, 0, 0),
    bracket(3494.0, 0.2277, 529.41, 42.86),
    bracket(3761.0, 0.257, 631.79, 42.86),
    bracket(6687.0, 0.2881, 748.76, 42.86),
    bracket(20468.0, 0.4244, 1660.2, 42.86),
    bracket(Infinity, 0.4717, 2628.34, 42.86),
  ],
};

export const CONTINENTE_2026: RegionRules = {
  region: 'continente',
  tables: { I: TABLE_I, II: TABLE_II, III: TABLE_III, IV: TABLE_IV, V: TABLE_V, VI: TABLE_VI, VII: TABLE_VII },
  /** Despacho 233-A/2026, n.º 5 h): with three or more dependents the marginal rate drops one point, in tables I–VII (alíneas a) e b) do n.º 1). */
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
   * Source: Despacho n.º 12523-A/2026, de 14 de outubro (Ministro de Estado e das Finanças, assinado em 13 de outubro),
   * ao abrigo do n.º 1 do artigo 99.º-F do Código do IRS:
   * https://diariodarepublica.pt/dr/detalhe/despacho/12523-a-2026-1180337885
   * Corroborated by the Ministério das Finanças ("Finanças à Lupa", 26 novembro 2026):
   * https://www.oe.gov.pt/financas-a-lupa/artigos/irs-porque-e-que-recebe-mais-em-novembro-e-o-que-muda-no-acerto-de-2027
   *
   * Rule: for rendimentos pagos ou colocados à disposição entre 1 e 30 de novembro de 2026, the withholding
   * computed with the tables of Despacho n.º 233-A/2026 is multiplied by `factor`, unless the monthly remuneration
   * exceeds the upper limit of the penultimate bracket of the applicable table (n.º 3). From 1 de dezembro the
   * unchanged tables apply again (n.º 7 e 9). n.º 4: titulares residentes em território português, com exceção
   * das Regiões Autónomas dos Açores e da Madeira (which have their own despachos).
   */
  novemberRelief: {
    /** n.º 2: "aplicável apenas 50 % desse valor" of the retenção computed under Despacho n.º 233-A/2026. */
    factor: 0.5,

    /**
     * n.º 3: no relief when the monthly remuneration exceeds "o limite superior do penúltimo escalão das tabelas de
     * retenção na fonte aplicáveis". The comparison is per table: the largest `Até` row of each table, i.e. the row
     * before "Superior a", in Despacho n.º 233-A/2026 (tables I–VII, trabalho dependente):
     * https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho-233-A-2026.pdf
     * Remuneration equal to the limit still gets the relief ("exceda"). That the compared value is R, the monthly
     * remuneration used for the table lookup, is an inference: the despacho says only "valor mensal".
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
     * in November, and n.º 1 keeps "as demais regras" of Despacho n.º 233-A/2026.
     * - salary: n.º 2.
     * - overtime: not named in the despacho; [INFERENCE] it is a "rendimento do trabalho dependente" paid in November
     *   (n.º 1 and n.º 2 of 12523-A/2026), so the factor applies to the retenção computed under the 233-A tables,
     *   including the overtime rule in n.º 5 f) of Despacho n.º 233-A/2026 (which concerns overtime only).
     * - twelfths: not named in the despacho; [INFERENCE] duodécimos are "rendimentos do trabalho dependente ... pagos
     *   ou colocados à disposição entre 1 e 30 de novembro de 2026", so n.º 1 and n.º 2 of 12523-A/2026 apply to them
     *   too (n.º 5 there, on a payment including more than one remuneração, points the same way). Despacho n.º 233-A/2026
     *   says nothing specific about duodécimos.
     * The subsídio de Natal (n.º 5) is also covered by the despacho, but the simulator assumes lump subsídios are
     * paid outside November, so it is not modelled.
     */
    covers: { salary: true, overtime: true, twelfths: true },
  },
};

/** Taxa contributiva do trabalhador, regime geral da Segurança Social. */
export const SS_EMPLOYEE_RATE = 0.11;

/**
 * Taxa contributiva da entidade empregadora, regime geral. Código dos Regimes Contributivos (Lei n.º 110/2009), art. 53.º:
 * taxa global de 34,75 %, "cabendo 23,75 % à entidade empregadora e 11 % ao trabalhador" (checked on DRE, versão consolidada de 2025-12-09):
 * https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2009-34514575-43545575
 */
export const SS_EMPLOYER_RATE = 0.2375;

/**
 * Subsídio de refeição, cash limit: Portaria n.º 51-B/2026/1, art. 1.º, "atualiza o subsídio de refeição para 6,15 €"
 * (checked on DRE). The portaria is written for the Administração Pública. Applying it to the private-sector
 * IRS exemption is an inference, not checked against the CIRS.
 */
export const MEAL_EXEMPT_CASH_PER_DAY = 6.15;

/**
 * Card or voucher limit: 70 % above the cash limit (10,455 €/day). Only secondary sources state this
 * (simula.pt, nomad-pt.com; some publish 10,46 €). Not checked against the CIRS article.
 */
export const MEAL_EXEMPT_CARD_PER_DAY = MEAL_EXEMPT_CASH_PER_DAY * 1.7;
