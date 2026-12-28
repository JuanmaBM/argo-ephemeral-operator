# Argo Ephemeral UI

## Local setup

Run these commands from a clean copy of web/ with Node.js 20 and npm. If the checkout includes tracked node_modules, copy the web sources to a temporary directory without node_modules, dist or dist-demo first.

```sh
npm ci --legacy-peer-deps
npm run test:api
npm run demo
```

Open the URL printed by Vite. The demo uses fictional environments held in memory. Refresh to reset them. Use fictional form values only. Settings disables credentials in demo mode.

## Standalone demo

Run `npm run build:demo` and serve only the contents of `dist-demo/` from a static HTTP server. Preview locally with `npm run preview -- --outDir dist-demo`. Assets use relative paths. Hash routing lets detail URLs survive refresh without server rewrites. The demo needs no cluster, tokens or API proxy. Check the Local demo badge, the settings notice and the absence of /api requests before sharing. Publish only after project approval.

## Connected console

Run `npm run dev` with the Go service on localhost port 8080. Open Settings and use Test and save. This checks GET /api/v1/metrics before saving the token in tab-scoped session storage. Clear the token when finished. Use an authorized test cluster. Changes in this mode affect real resources.

Run `npm run build` for the connected UI in dist/. Serve it behind the existing reverse proxy with SPA fallback and /api forwarding. Keep it separate from the public demo.

## CatCSS

The css script runs the installed CatCSS 2.2 CLI before each start or build. It scans src and index.html, includes selected components and writes src/catcss.generated.css. Do not edit or commit this file. When adding a component, update the list in package.json. Add dynamic utility names with --keep. Run `npm run css` again after changing classes during development.

## Release checks

Run `npm run test:api`, both builds and `npm audit`. Check keyboard focus, drawer dismissal, table scrolling, theme contrast and the CatCSS link on narrow and wide screens. HTTP fixtures do not validate real cluster permissions.
