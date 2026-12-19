# MEGA Marketplace

Algerian classifieds marketplace (TanStack Start + Supabase).

## Development

```sh
bun install
bun run dev
```

The dev server listens on http://localhost:3000.

## Browserless smoke check

`scripts/browserless-smoke.ts` is a Playwright workflow that opens
https://example.com in a Browserless managed browser, not a local Chromium.

1. Create an API token at https://browserless.io/account/.
2. Put it in `.env.local`, which git ignores: `BROWSERLESS_TOKEN=your-token`.
3. Run `bun run browserless:smoke`. It prints the page title.

`.env.example` declares `BROWSERLESS_TOKEN` with an empty value. Never commit a
real token.

## Checks

```sh
bun run typecheck
bun run lint
bun run test
bun run build
```

|  |  |
| --- | --- |
|  |  |
|  |  |
