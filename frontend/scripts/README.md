# Frontend command helpers

`test-snapshot.mjs` checks that the generated scientific snapshot exists and runs Vitest
with the real-data requirement enabled. Invoke it through `npm run test:integration`.
It does not generate or modify scientific data. The Python pipeline owns that export.
