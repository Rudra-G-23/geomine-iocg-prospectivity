import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// These suites check the complete generated scientific snapshot, never a fabricated fixture.
// An absent directory is expected on a fresh clone. An incomplete present directory must fail.
const snapshotExists = existsSync(resolve(import.meta.dirname, "public/snapshot"));
const snapshotSuites = [
  "src/tests/data.test.ts",
  "src/tests/presentation.test.ts",
  "src/interactions/scaleTour.test.ts",
  "src/analyst/analyst.test.ts",
  "src/analyst/selectedCell.test.ts",
  "src/map/viewActions.test.ts",
  "src/search/cellTransfer.test.ts",
  "src/search/localSearch.test.ts",
];
if (process.env.VITEST && !snapshotExists) {
  if (process.env.GEOMINE_REQUIRE_SNAPSHOT === "1") {
    throw new Error("Real-data checks require public/snapshot. Run the Python pipeline first.");
  }
  console.warn("GeoMine: generated snapshot absent; 8 real-data suites excluded. API/unit checks still run. After the pipeline, npm test includes all suites; npm run test:integration requires them.");
}

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": {
        target: process.env.GEOMINE_DEV_API_URL || "http://127.0.0.1:8000",
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  build: { sourcemap: false, chunkSizeWarningLimit: 1500 },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    exclude: [...configDefaults.exclude, ...(snapshotExists ? [] : snapshotSuites)],
    maxWorkers: 1,
  },
});
