/**
 * Portugal, Continente — November 2026 withholding relief on rendimentos do trabalho dependente.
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
 * unchanged tables apply again (n.º 7 and 9).
 */
export const NOVEMBER_2026_RELIEF = {
  /** n.º 4: titulares residentes em território português, com exceção das Regiões Autónomas dos Açores e da Madeira. */
  regions: ['continente'],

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
   * - christmasSubsidy: n.º 5 ("subsídio de Natal ... aplica-se igualmente o disposto no n.º 2").
   * - overtime: not named in the despacho; [INFERENCE] it is a "rendimento do trabalho dependente" paid in November
   *   (n.º 1 and n.º 2 of 12523-A/2026), so the factor applies to the retenção computed under the 233-A tables,
   *   including the overtime rule in n.º 5 f) of Despacho n.º 233-A/2026 (which concerns overtime only).
   * - twelfths: not named in the despacho; [INFERENCE] duodécimos are "rendimentos do trabalho dependente ... pagos
   *   ou colocados à disposição entre 1 e 30 de novembro de 2026", so n.º 1 and n.º 2 of 12523-A/2026 apply to them
   *   too (n.º 5 there, on a payment including more than one remuneração, points the same way). Despacho n.º 233-A/2026
   *   says nothing specific about duodécimos.
   */
  covers: {
    salary: true,
    christmasSubsidy: true,
    overtime: true,
    twelfths: true,
  },
} as const;
