"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { checkSkyBlockTags } = require("./skyblock-tags");

const bundle = (version, loader = "fabric") => ({
  path: `/oneclient/bundles/stable/skyblock-${version}-${loader}.mrpack`,
});
const deepFreeze = { minor_version: 4, loader: "fabric", tags: ["SkyBlock"] };
const catalog = (entries, tags) => ({ clusters: [{ major_version: 26, entries, tags }] });

test("rejects the old Deep Freeze SkyBlock tag when only another release has a bundle", () => {
  assert.deepEqual(checkSkyBlockTags(catalog([deepFreeze]), {
    versions: { "26.3": { fabric: [bundle("26.3")] }, "26.4": { fabric: [] } },
  }), ["26.4 (fabric): SkyBlock tag has no matching stable bundle"]);
});

test("requires the SkyBlock bundle to match the advertised loader", () => {
  assert.equal(checkSkyBlockTags(catalog([deepFreeze]), {
    versions: { "26.4": { quilt: [bundle("26.4", "quilt")] } },
  }).length, 1);
  assert.deepEqual(checkSkyBlockTags(catalog([deepFreeze]), {
    versions: { "26.4": { fabric: [bundle("26.4")] } },
  }), []);
});

test("uses inherited cluster tags unless the release overrides the tag list", () => {
  const entry = { ...deepFreeze, tags: undefined };
  assert.equal(checkSkyBlockTags(catalog([entry], ["SkyBlock"]), { versions: {} }).length, 1);
  assert.deepEqual(checkSkyBlockTags(catalog([{ ...entry, tags: [] }], ["SkyBlock"]), { versions: {} }), []);
});

test("matches legacy and patch release version formats", () => {
  const versions = { clusters: [
    { major_version: 21, entries: [{ ...deepFreeze, minor_version: 11 }] },
    { major_version: 26, entries: [{ ...deepFreeze, minor_version: 1, patch_version: 2 }] },
  ] };
  assert.deepEqual(checkSkyBlockTags(versions, { versions: {
    "1.21.11": { fabric: [bundle("1.21.11")] },
    "26.1.2": { fabric: [bundle("26.1.2")] },
  } }), []);
});
