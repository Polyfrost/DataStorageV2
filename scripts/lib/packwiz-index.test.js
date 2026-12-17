"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { checkModIndex } = require("./packwiz-index.js");

function fixture(t, metafile = true) {
  const bundle = fs.mkdtempSync(path.join(os.tmpdir(), "packwiz-index-"));
  t.after(() => fs.rmSync(bundle, { recursive: true, force: true }));
  const set = (name, value) => fs.writeFileSync(path.join(bundle, name), value);
  const hash = data => createHash("sha256").update(data).digest("hex");
  const mod = 'filename = "example-26.4.jar"\nenabled = true\n';
  const index = `hash-format = "sha256"\n[[files]]\nfile = "mods/example.pw.toml"\nhash = "${hash(mod)}"\nmetafile = ${metafile}\n`;
  fs.mkdirSync(path.join(bundle, "mods"));
  set("mods/example.pw.toml", mod);
  set("index.toml", index);
  set("pack.toml", `[index]\nfile = "index.toml"\nhash-format = "sha256"\nhash = "${hash(index)}"\n`);
  return { set, run: () => checkModIndex(bundle, fs.readdirSync(path.join(bundle, "mods"))), bundle };
}

test("accepts a 26.4 bundle with an up-to-date index", t => {
  assert.deepEqual(fixture(t).run(), []);
});

test("catches edited, added, or removed mod metadata without a refresh", t => {
  const { set, run, bundle } = fixture(t);
  set("mods/example.pw.toml", 'enabled = false\n');
  assert.match(run().join("\n"), /example\.pw\.toml does not match its index/);
  set("mods/added.pw.toml", 'enabled = true\n');
  assert.match(run().join("\n"), /added\.pw\.toml is missing as a metafile/);
  fs.unlinkSync(path.join(bundle, "mods/example.pw.toml"));
  assert.match(run().join("\n"), /example\.pw\.toml is indexed but missing/);
});

test("catches a changed index when pack.toml still pins the old hash", t => {
  const { bundle, run } = fixture(t);
  fs.appendFileSync(path.join(bundle, "index.toml"), "# changed\n");
  assert.match(run().join("\n"), /pack\.toml does not match index\.toml/);
});

test("requires an index entry to be flagged as a metafile", t => {
  assert.match(fixture(t, false).run().join("\n"), /example\.pw\.toml is missing as a metafile/);
});
