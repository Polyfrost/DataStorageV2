"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { cleanVersion } = require("./mod-updates.js");

const mc = ["1.14", "1.14.4", "1.20.1", "1.21.1", "1.21.10"];

test("a Minecraft version before + is dropped", () => {
  assert.equal(cleanVersion("1.21.1+0.5.8", mc), "0.5.8");
  assert.equal(cleanVersion("mc1.21.1+0.5.8", mc), "0.5.8");
  assert.equal(cleanVersion("0.116.13+1.21.1", mc), "0.116.13");
});

test("a mod version that is also a Minecraft version is kept", () => {
  // Fabric Language Kotlin supports every version from 1.14 on
  assert.equal(cleanVersion("1.14.4+kotlin.2.5.0", mc), "1.14.4");
  assert.equal(cleanVersion("1.20.1+build.3", mc), "1.20.1");
});
