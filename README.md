# salary-sim

Net salary simulator for Portugal, 2026. Enter the gross monthly salary and your situation and see the monthly and yearly net pay, with Segurança Social, IRS withholding and meal allowance broken down.

Live: https://salary-sim.n8b0ur.dev

## Scope

- Continente, Açores and Madeira, dependent work (Categoria A).
- IRS withholding tables I to VII, for holders without and with incapacidade ≥ 60 %:
  - Continente: [Despacho n.º 233-A/2026](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho-233-A-2026.pdf).
  - Açores: [Despacho n.º 1179/2026](https://diariodarepublica.pt/dr/detalhe/despacho/1179-2026-1033397644).
  - Madeira: [Despacho n.º 19/2026](https://joram.madeira.gov.pt/joram/2serie/Ano%20de%202026/IISerie-013-2026-01-20Supl4.pdf).
- Disability: the holder, the spouse (married, single holder) and dependents with incapacidade ≥ 60 %.
- Overtime (trabalho suplementar), other income subject to IRS and Segurança Social, other income subject to IRS only, and exempt income.
- Segurança Social at 11 %, or the rate you enter. The employer rate (23,75 %) is fixed.
- Meal allowance, cash or card. The cash exempt limit is 6,15 €/day (Portaria n.º 51-B/2026/1). The card limit is 1,7 × the cash limit; only secondary sources state it.
- Holiday and Christmas subsidies paid as lump sums or partly or fully in twelfths (duodécimos).
- November 2026 withholding relief (50 % of the withholding, up to the penultimate-bracket limit of each table) for Continente ([Despacho n.º 12523-A/2026](https://diariodarepublica.pt/dr/detalhe/despacho/12523-a-2026-1180337885)), Açores ([Despacho n.º 12610-A/2026](https://diariodarepublica.pt/dr/detalhe/despacho/12610-a-2026-1180906813)) and Madeira ([Despacho n.º 434/2026](https://joram.madeira.gov.pt/joram/2serie/Ano%20de%202026/IISerie-196-2026-10-29Supl.pdf)).
- Employer cost, annual gross and net, and the withholding bracket used.
- A share link: the form values are kept in the page address.

Not covered: IRS Jovem, pensions (tables VIII to XI), the n.º 6 multiplier for disabled dependents, past years, self-employment, the yearly IRS settlement.

The result estimates monthly withholding. It is not the final IRS owed.

## Development

Requires Node.js.

```sh
npm install
npm run dev      # local server at http://localhost:5173
npm test         # unit tests (vitest)
npm run check    # typecheck
npm run build    # production build to dist/
```

## Deploy

Cloudflare Workers static assets, configured in `wrangler.jsonc`. Every push to `master` deploys through `.github/workflows/deploy.yml` after check, tests and build pass; the workflow can also be run by hand from the Actions tab. It needs the repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Manual deploy:

```sh
npm run build
npx wrangler deploy
```

## Layout

| Path | Purpose |
|---|---|
| `src/rules/types.ts` | Types shared by the rules files |
| `src/rules/table.ts` | Bracket helper and the penultimate-bracket limit |
| `src/rules/pt-2026.ts` | Continente tables, Segurança Social and meal allowance values for 2026, with sources |
| `src/rules/pt-acores-2026.ts` | Açores tables for 2026 |
| `src/rules/pt-madeira-2026.ts` | Madeira tables for 2026 |
| `src/rules/index.ts` | Rules by region |
| `src/rules/*.test.ts` | Table data checked against each despacho's effective-rate column |
| `src/rules/table-checksum.ts` | Shared helper for those checks |
| `src/calc.ts` | Calculation, no DOM |
| `src/parse.ts` | Form input validation |
| `src/share.ts` | Share link: form values to and from the query string |
| `src/main.ts` | DOM rendering |
| `src/calc.test.ts` | Reference cases |
| `src/parse.test.ts` | Input validation cases |
