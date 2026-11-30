import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { siteUrl } from "../site.config.mjs";

const next = String(siteUrl).replace(/\/$/, "");
if (!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(next)) {
  throw new Error("siteUrl in site.config.mjs must be an https origin, without a path");
}

const configPath = "public/site-config.js";
let previous = next;
if (existsSync(configPath)) {
  const match = readFileSync(configPath, "utf8").match(/EURO_CLICK_SITE_URL\s*=\s*"([^"]+)"/);
  if (match) previous = match[1];
}

writeFileSync(configPath, `window.EURO_CLICK_SITE_URL=${JSON.stringify(next)};\n`);

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (/\.(html|js|css|xml|txt)$/.test(name)) files.push(path);
  }
  return files;
}

if (previous === next) {
  console.log(`Site URL already set to ${next}`);
  process.exit(0);
}

let changed = 0;
for (const file of walk("public")) {
  if (file === configPath) continue;
  const text = readFileSync(file, "utf8");
  if (!text.includes(previous)) continue;
  writeFileSync(file, text.replaceAll(previous, next));
  changed += 1;
}

console.log(`Rewrote ${changed} public files from ${previous} to ${next}`);
