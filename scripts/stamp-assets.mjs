#!/usr/bin/env node
/**
 * Automatically stamps content-hash ?v=<8-char-sha256> onto local JS/CSS tags
 * in adventure/index.html so browsers never serve stale cached assets.
 *
 * Usage:
 *   node scripts/stamp-assets.mjs          # updates adventure/index.html in place
 *   node scripts/stamp-assets.mjs --check  # exits 1 if any local asset hash is stale
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const advDir = path.join(rootDir, "adventure");
const indexPath = path.join(advDir, "index.html");
const checkOnly = process.argv.includes("--check");

function hashFile(relPath) {
  const full = path.join(advDir, relPath);
  if (!fs.existsSync(full)) return null;
  const buf = fs.readFileSync(full);
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 8);
}

const original = fs.readFileSync(indexPath, "utf8");
let stampedCount = 0;

const updated = original.replace(
  /((?:src|href)=["'])((?:js|css)\/[^"'?#]+)(?:\?v=[^"'#]*)?(["'])/g,
  (match, prefix, relPath, suffix) => {
    const h = hashFile(relPath);
    if (!h) return match;
    stampedCount++;
    return `${prefix}${relPath}?v=${h}${suffix}`;
  }
);

if (checkOnly) {
  if (updated !== original) {
    console.error("Asset hashes in adventure/index.html are out of date. Run: node scripts/stamp-assets.mjs");
    process.exit(1);
  }
  console.log(`OK: ${stampedCount} local assets in adventure/index.html match content hashes.`);
  process.exit(0);
}

if (updated !== original) {
  fs.writeFileSync(indexPath, updated, "utf8");
  console.log(`Stamped ${stampedCount} local JS/CSS assets in adventure/index.html.`);
} else {
  console.log(`No changes needed (${stampedCount} local JS/CSS assets already up to date).`);
}
