"use strict";

/**
 * Fails when a mod in any bundle has no entry in PolyPlus's bundled mod order, since OneConfig
 * sorts cards missing from that order to the top of the mod list.
 *
 * Native OneConfig card ids are read from each jar's bytecode. Mods without a card (libraries, mods
 * without a config screen, cards OneConfig hides) and compat card ids that differ from the mod id go
 * in scripts/mod-order-check.json.
 *
 * MOD_ORDER overrides where the order is read from (a path or URL), e.g. a local PolyPlus checkout.
 */

const fs = require("node:fs");
const path = require("node:path");
const toml = require("@iarna/toml");
const { loadMod, ensureCached, cacheKeyFor } = require("./lib/modmeta.js");
const { checkModOrder } = require("./lib/mod-order.js");
const { configIdsFromJar } = require("./lib/config-ids.js");

const MRPACKS_DIR = path.join(__dirname, "..", "data", "oneclient", "bundles", ".mrpacks");
const CONFIG_FILE = path.join(__dirname, "mod-order-check.json");
const DEFAULT_ORDER =
  "https://raw.githubusercontent.com/Polyfrost/PolyPlus/main/src/main/resources/assets/polyplus/mod-order";
const CONCURRENCY = 16;

async function readOrder(source) {
  if (!/^https?:\/\//.test(source)) return fs.readFileSync(source, "utf-8").split("\n");
  const res = await fetch(source);
  if (!res.ok) throw new Error(`could not fetch ${source} (${res.status})`);
  return (await res.text()).split("\n");
}

function packMods() {
  const out = [];
  for (const versionDir of fs.readdirSync(MRPACKS_DIR)) {
    if (!/-(fabric|ornithe)$/.test(versionDir)) continue;
    for (const category of fs.readdirSync(path.join(MRPACKS_DIR, versionDir))) {
      const modsDir = path.join(MRPACKS_DIR, versionDir, category, "mods");
      if (!fs.existsSync(modsDir)) continue;
      for (const f of fs.readdirSync(modsDir)) {
        if (f.endsWith(".pw.toml")) out.push({ versionDir, pw: toml.parse(fs.readFileSync(path.join(modsDir, f), "utf-8")) });
      }
    }
  }
  return out;
}

async function main() {
  const orderSource = process.env.MOD_ORDER || DEFAULT_ORDER;
  const order = await readOrder(orderSource);
  const config = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));

  const entries = packMods();
  const byKey = new Map(entries.map((e) => [cacheKeyFor(e.pw), e.pw]));
  const ids = new Map();
  const configIds = new Map();
  const keys = [...byKey.keys()];
  let next = 0;
  let failedLoads = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < keys.length) {
        const key = keys[next++];
        const pw = byKey.get(key);
        let scan;
        try {
          scan = await configIdsFromJar(await ensureCached(pw));
        } catch (e) {
          failedLoads++;
          console.error(`❌ ${pw.filename}: ${e.message}`);
          continue;
        }
        for (const cls of scan.unreadable) console.log(`⚠️  ${pw.filename}: ${cls} computes its config id at runtime, so it can't be checked`);
        configIds.set(key, scan.ids);
        const res = await loadMod(pw);
        if (res.primary?.id) ids.set(key, res.primary.id);
        else if (res.warnings.some((w) => !w.includes("no fabric.mod.json"))) {
          failedLoads++;
          console.error(`❌ ${res.warnings.join("; ")}`);
        }
      }
    })
  );

  const mods = new Map();
  for (const { versionDir, pw } of entries) {
    const key = cacheKeyFor(pw);
    const id = ids.get(key);
    if (!id) continue;
    if (!mods.has(id)) mods.set(id, { name: pw.name, versions: new Set(), configIds: new Map() });
    const mod = mods.get(id);
    mod.versions.add(versionDir);
    for (const c of configIds.get(key)) {
      if (!mod.configIds.has(c)) mod.configIds.set(c, new Set());
      mod.configIds.get(c).add(versionDir);
    }
  }

  const { missing, stale } = checkModOrder(mods, order, config);
  for (const id of stale) console.log(`⚠️  ${id} is in mod-order-check.json but in no bundle`);
  console.log(`Checked ${mods.size} mods against ${orderSource}`);
  if (missing.length === 0 && failedLoads === 0) {
    console.log("✅ every mod is in the PolyPlus mod order or ignored");
    return;
  }
  for (const m of missing) {
    console.error(
      `❌ ${m.name} (${m.id}) in ${m.versions.join(", ")}: add ${m.cards.map((c) => `"${c}"`).join(", ")} to ` +
        `PolyPlus src/main/resources/assets/polyplus/mod-order, or add it to scripts/mod-order-check.json ` +
        `("aliases" if its card id differs, "ignore" if it has no mod card)`
    );
  }
  process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
