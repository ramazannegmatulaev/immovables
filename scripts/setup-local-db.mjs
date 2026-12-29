import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import "./sites-env.mjs";

// Bootstrap the initial schema in local Miniflare only. Preserve existing
// catalogs, including those created manually before this helper was added.
const initial = readFileSync("drizzle/0000_empty_manta.sql", "utf8");
const bootstrap = ".sites-runtime/local-initial.sql";
writeFileSync(bootstrap, initial.replaceAll("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS "));
execFileSync(process.execPath, [
  "./node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB",
  "--local", "--config", "dist/server/wrangler.json",
  "--persist-to", ".wrangler/state", "--file", bootstrap,
], { stdio: "inherit" });
console.log("Локальная база готова. Для запуска выполните npm run dev");
