import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(__dirname, "..");
export const seedAssetsDir = path.join(rootDir, "seed-assets");
export const uploadsDir = path.join(rootDir, "uploads");

/** Recursively copy every file from seed-assets into uploads, preserving relative paths. */
export function syncSeedAssets() {
  if (!fs.existsSync(seedAssetsDir)) {
    throw new Error(`Missing seed-assets folder at ${seedAssetsDir}`);
  }
  fs.mkdirSync(uploadsDir, { recursive: true });

  const copied = [];
  function walk(dir, rel = "") {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const from = path.join(dir, entry.name);
      const nextRel = rel ? path.join(rel, entry.name) : entry.name;
      if (entry.isDirectory()) {
        walk(from, nextRel);
        continue;
      }
      const to = path.join(uploadsDir, nextRel);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
      copied.push({
        filename: nextRel.replace(/\\/g, "/"),
        url: `/uploads/${nextRel.replace(/\\/g, "/")}`,
        alt: path.basename(entry.name, path.extname(entry.name)).replace(/[-_]/g, " "),
      });
    }
  }

  walk(seedAssetsDir);
  return copied;
}
