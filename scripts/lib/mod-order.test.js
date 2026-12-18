"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { checkModOrder } = require("./mod-order.js");

test("matches mod id, config file names and aliases; requires every native config id; skips ignored mods", () => {
  const mod = (name, ...versions) => ({ name, versions: new Set(versions) });
  const mods = new Map([
    ["appleskin", mod("AppleSkin", "26.3-fabric")],
    ["chatting", mod("Chatting", "26.3-fabric")],
    ["skyocean", mod("SkyOcean", "26.3-fabric")],
    ["polynametag", mod("PolyNametag", "26.3-fabric")],
    ["fabric-api", mod("Fabric API", "26.3-fabric")],
    ["newmod", mod("New Mod", "26.3-fabric", "1.21.11-fabric")],
    [
      "native",
      {
        ...mod("Native", "26.3-fabric", "1.8.9-ornithe"),
        configIds: new Map([
          ["native.json", new Set(["26.3-fabric", "1.8.9-ornithe"])],
          ["native-1.8.9.json", new Set(["1.8.9-ornithe"])],
          ["native-hidden.json", new Set(["26.3-fabric"])],
        ]),
      },
    ],
  ]);
  const order = ["appleskin", "chatting.json", " skyocean/config ", "nametag.json", "native", "native.json", ""];
  const config = { aliases: { polynametag: ["nametag.json"], gone: ["x"] }, ignore: { "fabric-api": "library", "native-hidden.json": "hidden", "gone.json": "x" } };

  assert.deepEqual(checkModOrder(mods, order, config), {
    missing: [
      { id: "native", name: "Native", versions: ["1.8.9-ornithe"], cards: ["native-1.8.9.json"] },
      { id: "newmod", name: "New Mod", versions: ["1.21.11-fabric", "26.3-fabric"], cards: ["newmod"] },
    ],
    stale: ["gone", "gone.json"],
    invalid: [],
  });
});

test("flags order lines that are not card ids", () => {
  const order = ["\uFEFFappleskin", "# Recommended order", "bad id", " ok:id/path-1.json\r"];
  assert.deepEqual(checkModOrder(new Map(), order, {}).invalid, ["\uFEFFappleskin", "# Recommended order", "bad id"]);
});
