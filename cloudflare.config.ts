import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "xbloom-recipe-lab",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-05",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      redactQueryString: true,
      logs: { enabled: true, headSamplingRate: 1 },
      traces: { enabled: true, headSamplingRate: 0.05 },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    // DB is intentionally absent. The demo store is the browser.
    // When a shared notebook is wanted, add:
    //   DB: bindings.d1({ name: "xbloom-recipe-lab", id: "<database-uuid>" }),
    // Apply db/d1/0001_recipes.sql first. Do not add a binding for model credentials.
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
