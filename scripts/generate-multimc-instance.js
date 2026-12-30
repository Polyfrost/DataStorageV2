#!/usr/bin/env node
// Builds a MultiMC/Prism instance zip for the 1.8.9 Ornithe bundles.

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const toml = require("@iarna/toml");
const { zipSync } = require("fflate");

const VERSION_DIR = path.join(__dirname, "../data/oneclient/bundles/.mrpacks/1.8.9-ornithe");
const MODRINTH_ONLY_DIR = path.join(__dirname, "../data/oneclient/bundles/.modrinth-only", path.basename(VERSION_DIR));
const OUTPUT = path.resolve(process.argv[2] || path.join(__dirname, ".cache/oneclient-1.8.9-ornithe-multimc.zip"));
// Polyfrost's mirror of Ornithe meta and maven, so publishing survives Ornithe outages.
const META = "https://meta.polyfrost.org/ornithe/v1";
const MAVEN = "https://meta.polyfrost.org/maven/";

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
  return res;
}
const getJson = async (url) => (await get(url)).json();
const json = (value) => Buffer.from(JSON.stringify(value, null, 4));

function collectMods(categories) {
  const mods = new Map();
  for (const category of categories) {
    for (const rel of fs.readdirSync(category, { recursive: true })) {
      if (!rel.endsWith(".pw.toml")) continue;
      const mod = toml.parse(fs.readFileSync(path.join(category, rel), "utf8"));
      if (mod.enabled === false) continue;
      const dest = path.posix.join(".minecraft", path.dirname(rel).split(path.sep).join("/"), mod.filename);
      if (!mods.has(dest)) mods.set(dest, mod.download);
    }
  }
  return mods;
}

async function download(dest, { url, hash, "hash-format": format }) {
  const data = Buffer.from(await (await get(url)).arrayBuffer());
  const actual = crypto.createHash(format).update(data).digest("hex");
  if (actual !== hash) throw new Error(`${format} mismatch for ${dest}: expected ${hash}, got ${actual}`);
  return data;
}

async function main() {
  const categories = fs
    .readdirSync(VERSION_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(VERSION_DIR, entry.name));
  if (fs.existsSync(MODRINTH_ONLY_DIR)) categories.push(MODRINTH_ONLY_DIR);
  const pack = toml.parse(fs.readFileSync(path.join(categories[0], "pack.toml"), "utf8"));
  const mc = pack.versions.minecraft;
  const loader = pack.versions.fabric;
  const javaMajors = pack["java-version-override"] ? [pack["java-version-override"]] : [25, 21, 17, 8];

  const [profile, gameLibraries] = await Promise.all([
    getJson(`${META}/versions/${mc}/${loader}.json`),
    getJson(`${META}/game-libraries.json`),
  ]);
  const intermediary = profile.libraries.find((lib) => lib.name.startsWith("net.ornithemc:calamus-intermediary"));
  if (!intermediary) throw new Error(`no Calamus intermediary for Minecraft ${mc}`);
  // Ornithe's gen2 version json, vendored from ornithemc.net/mc-versions/gen2/version/manifest/<mc>.json
  const vanilla = JSON.parse(fs.readFileSync(path.join(__dirname, `ornithe-${mc}.json`), "utf8"));
  // LWJGL already comes from the vanilla json; the mirror adds its own copies here
  const extraLibs = (gameLibraries[mc] || [])
    .filter((lib) => !lib.name.startsWith("org.lwjgl"))
    .map(({ name, url }) => ({ name, url }));
  const jvmArgs = (profile.arguments?.jvm || []).filter((arg) => typeof arg === "string");

  const lwjgl = vanilla.libraries.find((lib) => lib.name.split(":")[1] === "lwjgl");
  const lwjglVersion = lwjgl.name.split(":")[2];
  const lwjglUid = lwjglVersion.startsWith("3") ? "org.lwjgl3" : "org.lwjgl";
  const lwjglName = `LWJGL ${lwjglVersion[0]}`;

  const traits = [];
  if (vanilla.mainClass.includes("launchwrapper")) traits.push("texturepacks");
  let minecraftArguments = vanilla.minecraftArguments || "";
  const gameArgs = (vanilla.arguments?.game || []).filter((arg) => typeof arg === "string");
  if (gameArgs.length) {
    minecraftArguments = gameArgs.join(" ");
    traits.push("FirstThreadOnMacOS");
  }

  const files = {};
  const components = [
    {
      cachedName: lwjglName,
      cachedVersion: lwjglVersion,
      cachedVolatile: true,
      dependencyOnly: true,
      uid: lwjglUid,
      version: lwjglVersion,
    },
    {
      cachedName: "Minecraft",
      cachedRequires: [{ suggests: lwjglVersion, uid: lwjglUid }],
      cachedVersion: mc,
      important: true,
      uid: "net.minecraft",
      version: mc,
    },
    {
      cachedName: "Intermediary Mappings",
      cachedRequires: [{ equals: mc, uid: "net.minecraft" }],
      cachedVersion: mc,
      dependencyOnly: true,
      uid: "net.fabricmc.intermediary",
      version: mc,
    },
    {
      cachedName: "Fabric Loader",
      cachedRequires: [{ uid: "net.fabricmc.intermediary" }],
      cachedVersion: loader,
      uid: "net.fabricmc.fabric-loader",
      version: loader,
    },
  ];

  files["instance.cfg"] = Buffer.from(
    [
      "InstanceType=OneSix",
      "MCLaunchMethod=LauncherPart",
      `name=OneClient ${mc} Ornithe`,
      "OverrideModDownloadLoaders=true",
      'ModDownloadLoaders=[\\"ornithe\\", \\"legacy-fabric\\", \\"babric\\"]',
      "OverrideEnv=true",
      'Env={\\"__GL_THREADED_OPTIMIZATIONS\\":\\"0\\"}',
      // MultiMC ignores the +jvmArgs patch
      "OverrideJavaArgs=true",
      "JvmArgs=-Dfabric.fixPackageAccess=true",
      "",
    ].join("\n"),
  );

  files["patches/net.minecraft.json"] = json({
    assetIndex: vanilla.assetIndex,
    compatibleJavaMajors: javaMajors,
    compatibleJavaName: "java-runtime-epsilon",
    formatVersion: 1,
    libraries: vanilla.libraries.filter((lib) => !lib.name.includes("org.ow2.asm")),
    mainClass: vanilla.mainClass,
    mainJar: {
      downloads: { artifact: vanilla.downloads.client },
      name: `com.mojang:minecraft:${mc}:client`,
    },
    minecraftArguments,
    name: "Minecraft",
    releaseTime: vanilla.releaseTime,
    requires: [{ suggests: lwjglVersion, uid: lwjglUid }],
    type: vanilla.type,
    uid: "net.minecraft",
    version: mc,
    ...(traits.length && { "+traits": traits }),
    ...(jvmArgs.length && { "+jvmArgs": jvmArgs }),
  });

  files["patches/net.fabricmc.intermediary.json"] = json({
    formatVersion: 1,
    libraries: [{ name: intermediary.name, url: MAVEN }],
    name: "Intermediary Mappings",
    requires: [{ equals: mc, uid: "net.minecraft" }],
    type: "release",
    uid: "net.fabricmc.intermediary",
    version: mc,
  });

  for (const lib of extraLibs) {
    const split = lib.name.lastIndexOf(":");
    const uid = lib.name.slice(0, split).replaceAll(":", ".");
    const name = lib.name.slice(lib.name.indexOf(":") + 1, split);
    const version = lib.name.slice(split + 1);
    files[`patches/${uid}.json`] = json({
      formatVersion: 1,
      libraries: [lib],
      name,
      type: "release",
      uid,
      version,
    });
    components.push({ cachedName: name, cachedVersion: version, uid });
  }

  if (!(lwjgl.downloads?.artifact?.url || "").startsWith("https://libraries.minecraft.net")) {
    files[`patches/${lwjglUid}.json`] = json({
      formatVersion: 1,
      name: lwjglName,
      type: "release",
      uid: lwjglUid,
      version: lwjglVersion,
    });
  }

  files["mmc-pack.json"] = json({ components, formatVersion: 1 });

  const mods = [...collectMods(categories)];
  console.log(`Downloading ${mods.length} files`);
  for (let i = 0; i < mods.length; i += 8) {
    await Promise.all(
      mods.slice(i, i + 8).map(async ([dest, source]) => {
        files[dest] = await download(dest, source);
      }),
    );
  }

  files[".minecraft/config/fabric_loader_dependencies.json"] = fs.readFileSync(
    path.join(categories[0], "config", "fabric_loader_dependencies.json")
  );

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, zipSync(files, { level: 0 }));
  console.log(`Wrote ${OUTPUT} (Minecraft ${mc}, Fabric Loader ${loader}, Java ${javaMajors.join("/")})`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
