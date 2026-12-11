"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { checkModOrder } = require("./mod-order.js");

test("matches mod id, config file names and aliases; skips ignored mods", () => {
  const mod = (name, ...versions) => ({ name, versions: new Set(versions) });
  const mods = new Map([
    ["appleskin", mod("AppleSkin", "26.3-fabric")],
    ["chatting", mod("Chatting", "26.3-fabric")],
    ["skyocean", mod("SkyOcean", "26.3-fabric")],
    ["polynametag", mod("PolyNametag", "26.3-fabric")],
    ["fabric-api", mod("Fabric API", "26.3-fabric")],
    ["newmod", mod("New Mod", "26.3-fabric", "1.21.11-fabric")],
  ]);
  const order = ["appleskin", "chatting.json", " skyocean/config ", "nametag.json", ""];
  const config = { aliases: { polynametag: ["nametag.json"], gone: ["x"] }, ignore: { "fabric-api": "library" } };

  assert.deepEqual(checkModOrder(mods, order, config), {
    missing: [{ id: "newmod", name: "New Mod", versions: ["1.21.11-fabric", "26.3-fabric"] }],
    stale: ["gone"],
  });
});
