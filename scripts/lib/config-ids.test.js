"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { configIdsFromJar } = require("./config-ids.js");

const hasJdk = (() => {
  try {
    execFileSync("javac", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const SOURCES = {
  "org/polyfrost/oneconfig/api/config/v1/Config.java": `package org.polyfrost.oneconfig.api.config.v1;
public abstract class Config {
  public Config(String id, String title) {}
}`,
  "mod/Ids.java": `package mod;
public class Ids { public static final String ID = "mod"; }`,
  "mod/MainConfig.java": `package mod;
import org.polyfrost.oneconfig.api.config.v1.Config;
public class MainConfig extends Config {
  public MainConfig() { super(Ids.ID + "-main.json", "Main"); }
  public MainConfig(int unused) { this(); }
}`,
  "mod/Base.java": `package mod;
import org.polyfrost.oneconfig.api.config.v1.Config;
public abstract class Base extends Config {
  protected Base(String id) { super(id, "Base"); }
}`,
  "mod/Child.java": `package mod;
public class Child extends Base {
  public Child() { super("mod-child.json"); }
}`,
  "mod/Runtime.java": `package mod;
import org.polyfrost.oneconfig.api.config.v1.Config;
public class Runtime extends Config {
  public Runtime() { super(System.getProperty("id"), "Runtime"); }
}`,
};

test("reads config ids from bytecode", { skip: !hasJdk && "no JDK" }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "config-ids-"));
  try {
    for (const [file, src] of Object.entries(SOURCES)) {
      fs.mkdirSync(path.dirname(path.join(dir, "src", file)), { recursive: true });
      fs.writeFileSync(path.join(dir, "src", file), src);
    }
    execFileSync("javac", ["-d", path.join(dir, "out"), ...Object.keys(SOURCES).map((f) => path.join(dir, "src", f))]);
    // the jar ships its own copy of Config only in this test, so drop it like a real mod jar would
    fs.rmSync(path.join(dir, "out", "org"), { recursive: true });
    execFileSync("jar", ["cf", path.join(dir, "mod.jar"), "-C", path.join(dir, "out"), "."]);

    assert.deepEqual(await configIdsFromJar(fs.readFileSync(path.join(dir, "mod.jar"))), {
      ids: ["mod-child.json", "mod-main.json"],
      unreadable: ["mod.Runtime"],
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
