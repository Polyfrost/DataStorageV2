"use strict";

const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const toml = require("@iarna/toml");

// Source packs use SHA-256 for internal hashes, independently of jar hashes.
function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function checkModIndex(bundlePath, mods) {
  const errors = [];
  function fail(message) {
    errors.push(`${bundlePath}: ${message}; run packwiz refresh --build`);
  }
  try {
    const pack = toml.parse(fs.readFileSync(path.join(bundlePath, "pack.toml"), "utf8"));
    const bytes = fs.readFileSync(path.join(bundlePath, "index.toml"));
    if (pack.index?.file !== "index.toml" || pack.index["hash-format"] !== "sha256" ||
        pack.index.hash !== digest(bytes)) {
      fail("pack.toml does not match index.toml");
    }
    const index = toml.parse(bytes.toString("utf8"));
    const indexed = new Map((index.files ?? []).map(entry => [entry.file, entry]));
    const expected = new Set(mods.filter(mod => mod.endsWith(".pw.toml")).map(mod => `mods/${mod}`));
    for (const file of expected) {
      const entry = indexed.get(file);
      if (entry?.metafile !== true) {
        fail(`${file} is missing as a metafile in index.toml`);
      } else if ((entry["hash-format"] ?? index["hash-format"]) !== "sha256" ||
                 entry.hash !== digest(fs.readFileSync(path.join(bundlePath, file)))) {
        fail(`${file} does not match its index.toml hash`);
      }
    }
    for (const file of indexed.keys()) {
      if (/^mods\/[^/]+\.pw\.toml$/.test(file) && !expected.has(file)) {
        fail(`${file} is indexed but missing from the bundle`);
      }
    }
  } catch (err) {
    fail(`could not read the Packwiz index (${err.message})`);
  }
  return errors;
}

module.exports = { checkModIndex };
