/** Fail visibly when real-data verification has not been prepared. */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const root = fileURLToPath(new URL("../", import.meta.url));
if (!existsSync(new URL("../public/snapshot", import.meta.url))) {
  console.error("The real snapshot is absent. From the repository root run: python geomine.py pipeline");
  process.exit(1);
}
const result = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--maxWorkers=1"], {
  cwd: root,
  env: { ...process.env, GEOMINE_REQUIRE_SNAPSHOT: "1" },
  stdio: "inherit",
});
process.exit(result.status ?? 1);
