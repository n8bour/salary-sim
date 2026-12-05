/**
 * Portugal, Continente, 2026 — rendimentos do trabalho dependente (Categoria A), titulares sem deficiência.
 *
 * Withholding tables I–III and their notes copied from Despacho n.º 233-A/2026, de 6 de janeiro
 * (DR n.º 3/2026, Suplemento, Série II), as published by the AT:
 * https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho-233-A-2026.pdf
 */

export type TableId = 'I' | 'II' | 'III';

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

const bracket = (upTo: number, rate: number, deduction: Deduction, perDependent: number): Bracket => ({
  upTo,
  rate,
  deduction,
  perDependent,
});

/** Tabela I — Não casado sem dependentes ou casado dois titulares. */
export const TABLE_I: WithholdingTable = {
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
export const TABLE_II: WithholdingTable = {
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
export const TABLE_III: WithholdingTable = {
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

/** Despacho 233-A/2026, n.º 5 h): with three or more dependents the marginal rate drops one point, in tables I–III (alíneas a) e b) do n.º 1). */
export const MANY_DEPENDENTS_THRESHOLD = 3;
export const MANY_DEPENDENTS_RATE_CUT = 0.01;

/** Taxa contributiva do trabalhador, regime geral da Segurança Social. */
export const SS_EMPLOYEE_RATE = 0.11;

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
