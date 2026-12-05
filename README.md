# salary-sim

Net salary simulator for Portugal, 2026. Enter the gross monthly salary and your situation and see the monthly and yearly net pay, with Segurança Social, IRS withholding and meal allowance broken down.

Live: https://salary-sim.tactical-bible-web.workers.dev

## Scope

- Mainland Portugal (Continente), dependent work (Categoria A), no disability.
- IRS withholding tables I, II and III from [Despacho n.º 233-A/2026](https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Despacho-233-A-2026.pdf).
- Segurança Social at 11 %.
- Meal allowance, cash or card. The cash exempt limit is 6,15 €/day (Portaria n.º 51-B/2026/1). The card limit is 1,7 × the cash limit; only secondary sources state it.
- Holiday and Christmas subsidies paid as lump sums or in twelfths (duodécimos).

Not covered: IRS Jovem, disability, Açores and Madeira, self-employment, the yearly IRS settlement.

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

Cloudflare Workers static assets, configured in `wrangler.jsonc`.

```sh
npm run build
npx wrangler deploy
```

## Layout

| Path | Purpose |
|---|---|
| `src/rules/pt-2026.ts` | Legal numbers for 2026, with sources |
| `src/calc.ts` | Calculation, no DOM |
| `src/parse.ts` | Form input validation |
| `src/main.ts` | DOM rendering |
| `src/calc.test.ts` | Reference cases |
