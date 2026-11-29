import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const config = fileURLToPath(new URL("../wrangler.local.json", import.meta.url));
const wrangler = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
if (!existsSync(wrangler)) throw new Error("Run npm run install:ci first.");
const secrets = new URL("../.dev.vars", import.meta.url);
if (!existsSync(secrets)) copyFileSync(new URL("../.dev.vars.example", import.meta.url), secrets);
const files = readdirSync(new URL("../drizzle/", import.meta.url)).filter(name => name.endsWith(".sql")).sort();
for (const file of files) {
  const result = spawnSync(process.execPath, [
    wrangler, "d1", "execute", "site-creator-d1", "--local", "--config", config,
    "--file", fileURLToPath(new URL("../drizzle/" + file, import.meta.url)),
  ], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    const output = (result.stdout ?? "") + (result.stderr ?? "");
    if (!/already exists|duplicate column name/i.test(output)) {
      process.stderr.write(output);
      process.exit(result.status ?? 1);
    }
  }
}
console.log("Local database ready. Run npm run dev and open http://localhost:5173.");
