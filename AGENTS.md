# AGENTS.md

Portuguese net salary simulator. Vite + vanilla TypeScript, deployed as Cloudflare Workers static assets.

## Rules

- Legal numbers (tax brackets, rates, limits) live only in `src/rules/<country>-<year>.ts`. Each value cites its source: the despacho, portaria or law, with a URL. Copy values from the primary source; never write them from memory. If only secondary sources state a value, say so in its comment.
- A new tax year is a new rules file. Do not edit the values of a past year.
- `src/calc.ts` stays DOM-free and pure. DOM code goes in `src/main.ts`. Input validation goes in `src/parse.ts`.
- Test expected values come from the legal formula worked out by hand, written in the test name. Never take them from the code's own output.
- UI copy is in Portuguese (pt-PT). Format money with `Intl.NumberFormat('pt-PT')`.
- No new dependencies, web fonts or external scripts without asking.

## Commands

```sh
npm run check    # typecheck
npm test         # unit tests
npm run build    # build to dist/
npm run dev      # local server
```

Run `check` and `test` before committing.

## Deploy

`npm run build && npx wrangler deploy` deploys the Worker `salary-sim` from `wrangler.jsonc`. Every push to `master` also deploys through `.github/workflows/deploy.yml`, so a push is a deploy. Ask before deploying or pushing.

Production URL is https://salary-sim.n8b0ur.dev (custom domain route in `wrangler.jsonc`, `workers_dev: false`). Do not re-enable workers.dev. Never add or change a route, custom domain or workers.dev setting without first asking the user for the domain and offering suggestions.
