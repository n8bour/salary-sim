import type { Bracket, Deduction, RegionRules, WithholdingTable } from './types';

/**
 * Região Autónoma da Madeira, 2026 — rendimentos do trabalho dependente (Categoria A), tabelas I–VII
 * (titulares sem e com deficiência).
 *
 * Tables I–VII and their notes (n.º 5) copied from Despacho n.º 19/2026, de 20 de janeiro, da Secretaria Regional
 * das Finanças (JORAM, II série, n.º 13, 4.º Suplemento), in force from 1 de janeiro de 2026:
 * https://joram.madeira.gov.pt/joram/2serie/Ano%20de%202026/IISerie-013-2026-01-20Supl4.pdf
 * The values of tables I and II (rows "Até 3 614", "6 585", "6 954", "21 411" and "Superior a") are those of the
 * Declaração de Retificação n.º 10/2026 (JORAM, II série, n.º 16, 3.º Suplemento, de 23 de janeiro), which republishes
 * the tables; tables III–VII are unchanged by it:
 * https://joram.madeira.gov.pt/joram/2serie/Ano%20de%202026/IISerie-016-2026-01-23Supl3.pdf
 * Despacho n.º 434/2026 (JORAM n.º 196, Suplemento, de 29 de outubro) only changes withholding paid in November 2026
 * (50 % of the table amount, except above the penultimate bracket) and keeps these tables from 1 de dezembro:
 * https://joram.madeira.gov.pt/joram/2serie/Ano%20de%202026/IISerie-196-2026-10-29Supl.pdf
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
    bracket(980.0, 0, 0, 0),
    bracket(1028.0, 0.0872, (r) => 0.0872 * 2.6 * (1356.92 - r), 21.43),
    bracket(1099.0, 0.1204, (r) => 0.1204 * 1.35 * (1696.78 - r), 21.43),
    bracket(1201.0, 0.1204, 97.17, 21.43),
    bracket(1623.0, 0.1763, 164.31, 21.43),
    bracket(2332.0, 0.223, 240.11, 21.43),
    bracket(3203.0, 0.2242, 242.91, 21.43),
    bracket(3614.0, 0.2727, 398.26, 21.43),
    bracket(6585.0, 0.2778, 416.7, 21.43),
    bracket(6954.0, 0.2802, 432.51, 21.43),
    bracket(21411.0, 0.2924, 517.35, 21.43),
    bracket(Infinity, 0.3278, 1275.3, 21.43),
  ],
};

/** Tabela II — Não casado com um ou mais dependentes. */
const TABLE_II: WithholdingTable = {
  id: 'II',
  brackets: [
    bracket(980.0, 0, 0, 0),
    bracket(1028.0, 0.0872, (r) => 0.0872 * 2.6 * (1356.92 - r), 34.29),
    bracket(1099.0, 0.1204, (r) => 0.1204 * 1.35 * (1696.78 - r), 34.29),
    bracket(1201.0, 0.1204, 97.17, 34.29),
    bracket(1623.0, 0.1763, 164.31, 34.29),
    bracket(2332.0, 0.223, 240.11, 34.29),
    bracket(3203.0, 0.2242, 242.91, 34.29),
    bracket(3614.0, 0.2727, 398.26, 34.29),
    bracket(6585.0, 0.2778, 416.7, 34.29),
    bracket(6954.0, 0.2802, 432.51, 34.29),
    bracket(21411.0, 0.2924, 517.35, 34.29),
    bracket(Infinity, 0.3278, 1275.3, 34.29),
  ],
};

/** Tabela III — Casado, único titular. */
const TABLE_III: WithholdingTable = {
  id: 'III',
  brackets: [
    bracket(997.0, 0, 0, 0),
    bracket(1099.0, 0.0872, (r) => 0.0872 * 1.35 * (1819.64 - r), 42.86),
    bracket(1141.0, 0.0872, 84.84, 42.86),
    bracket(1857.0, 0.1033, 103.22, 42.86),
    bracket(2485.0, 0.1091, 114.0, 42.86),
    bracket(3331.0, 0.1236, 150.04, 42.86),
    bracket(3895.0, 0.1404, 206.01, 42.86),
    bracket(6673.0, 0.1595, 280.41, 42.86),
    bracket(6878.0, 0.2213, 692.81, 42.86),
    bracket(21411.0, 0.2493, 885.4, 42.86),
    bracket(Infinity, 0.3278, 2566.17, 42.86),
  ],
};

/** Tabela IV — Não casado ou casado dois titulares sem dependentes, pessoa com deficiência (no per-dependent column). */
const TABLE_IV: WithholdingTable = {
  id: 'IV',
  brackets: [
    bracket(2053.0, 0, 0, 0),
    bracket(2591.0, 0.149, 305.9, 0),
    bracket(3622.0, 0.1863, 402.55, 0),
    bracket(4668.0, 0.2289, 556.85, 0),
    bracket(7066.0, 0.2616, 709.5, 0),
    bracket(7168.0, 0.2752, 805.6, 0),
    bracket(21625.0, 0.3058, 1024.95, 0),
    bracket(Infinity, 0.3278, 1500.7, 0),
  ],
};

/** Tabela V — Não casado, com um ou mais dependentes, pessoa com deficiência. */
const TABLE_V: WithholdingTable = {
  id: 'V',
  brackets: [
    bracket(2345.0, 0, 0, 0),
    bracket(2591.0, 0.1382, 324.08, 42.86),
    bracket(3622.0, 0.1863, 448.71, 42.86),
    bracket(4668.0, 0.2289, 603.01, 42.86),
    bracket(7066.0, 0.2616, 755.66, 42.86),
    bracket(7168.0, 0.2752, 851.76, 42.86),
    bracket(21625.0, 0.3058, 1071.11, 42.86),
    bracket(Infinity, 0.3278, 1546.86, 42.86),
  ],
};

/** Tabela VI — Casado dois titulares, com um ou mais dependentes, pessoa com deficiência. */
const TABLE_VI: WithholdingTable = {
  id: 'VI',
  brackets: [
    bracket(2019.0, 0, 0, 0),
    bracket(2528.0, 0.1566, 316.18, 21.43),
    bracket(3049.0, 0.1768, 367.25, 21.43),
    bracket(4272.0, 0.1781, 371.22, 21.43),
    bracket(5734.0, 0.228, 584.4, 21.43),
    bracket(7066.0, 0.2595, 765.03, 21.43),
    bracket(7550.0, 0.2752, 875.97, 21.43),
    bracket(21625.0, 0.3058, 1107.0, 21.43),
    bracket(Infinity, 0.3278, 1582.75, 21.43),
  ],
};

/** Tabela VII — Casado, único titular, pessoa com deficiência. */
const TABLE_VII: WithholdingTable = {
  id: 'VII',
  brackets: [
    bracket(3061.0, 0, 0, 0),
    bracket(4668.0, 0.0883, 270.29, 42.86),
    bracket(7066.0, 0.1334, 480.82, 42.86),
    bracket(7168.0, 0.2503, 1306.84, 42.86),
    bracket(21625.0, 0.281, 1526.9, 42.86),
    bracket(Infinity, 0.3278, 2538.95, 42.86),
  ],
};

export const MADEIRA_2026: RegionRules = {
  region: 'madeira',
  tables: { I: TABLE_I, II: TABLE_II, III: TABLE_III, IV: TABLE_IV, V: TABLE_V, VI: TABLE_VI, VII: TABLE_VII },
  /** Despacho n.º 19/2026, n.º 5 h): with three or more dependents the marginal rate drops one point, in tables I–VII (alíneas a) e b) do n.º 1). */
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
   * Source: Despacho n.º 434/2026, de 29 de outubro (Secretário Regional das Finanças, JORAM, II série, n.º 196,
   * Suplemento), ao abrigo do n.º 1 do artigo 99.º-F do Código do IRS:
   * https://joram.madeira.gov.pt/joram/2serie/Ano%20de%202026/IISerie-196-2026-10-29Supl.pdf
   *
   * Rule: for rendimentos pagos ou colocados à disposição entre 1 e 30 de novembro de 2026 a titulares residentes na
   * Região Autónoma da Madeira (n.º 4), the withholding computed with the tables of Despacho n.º 19/2026 is
   * multiplied by `factor`, unless the monthly remuneration exceeds the upper limit of the penultimate bracket of
   * the applicable table (n.º 3). From 1 de dezembro the unchanged tables apply again (n.º 7 e 9).
   */
  novemberRelief: {
    /** n.º 2: "aplicável apenas 50% desse valor" of the retenção computed under Despacho n.º 19/2026. */
    factor: 0.5,

    /**
     * n.º 3: no relief for "cujo valor mensal exceda o limite superior do penúltimo escalão das tabelas de retenção
     * na fonte aplicáveis". Per table: the second-to-last `upTo` of the Madeira tables of Despacho n.º 19/2026 (the
     * row before "Superior a"), with the values of Declaração de Retificação n.º 10/2026 for tables I and II.
     * Remuneration equal to the limit still gets the relief ("exceda"). That the compared value is R, the monthly
     * remuneration used for the table lookup, is an inference: the despacho says only "valor mensal".
     */
    maxRemunerationByTable: {
      I: 21411,
      II: 21411,
      III: 21411,
      IV: 21625,
      V: 21625,
      VI: 21625,
      VII: 21625,
    },

    /**
     * What the factor applies to. n.º 2 halves "o montante da retenção na fonte a efetuar" on the rendimentos paid
     * in November, and n.º 1 keeps "as demais regras" of Despacho n.º 19/2026.
     * - salary: n.º 2.
     * - overtime: not named in the despacho; [INFERENCE] it is a "rendimento do trabalho dependente" paid in November
     *   (n.º 1 and n.º 2 of 434/2026), so the factor applies to the retenção computed under the 19/2026 tables,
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
