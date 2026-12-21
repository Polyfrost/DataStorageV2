const fs = require("fs");
const path = require("path");

const toml = require("@iarna/toml");
const { readPriorities, priorityFor } = require("./lib/mod-priority.js");
const { loadMod, cacheKeyFor } = require("./lib/modmeta.js");

const REPO_ROOT = path.join(__dirname, "..");
const MRPACKS_DIR = path.join(
  REPO_ROOT,
  "data",
  "oneclient",
  "bundles",
  ".mrpacks"
);
const DEFAULT_OUTPUT = path.join(REPO_ROOT, "data", "oneclient", "mods.json");

const IGNORED_VERSIONS = [];

const MODRINTH_API = "https://api.modrinth.com/v2";
const USER_AGENT =
  "Polyfrost/DataStorageV2 (data-v2.polyfrost.org) generate-mods-json";
const BATCH_SIZE = 100;
const FETCH_ATTEMPTS = 5;
const JAR_CONCURRENCY = 16;

const DIR_TYPES = {
  mods: "mod",
};

const warnings = [];
function warn(message) {
  warnings.push(message);
  console.warn(`::warning::${message}`);
}

function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na !== nb) return na - nb;
  }
  return a.localeCompare(b);
}

function parseVersionDir(dir) {
  const index = dir.lastIndexOf("-");
  if (index === -1) return { minecraft: dir, loader: null };
  return {
    minecraft: dir.slice(0, index),
    loader: dir.slice(index + 1).toLowerCase(),
  };
}

function readBundle(bundleDir) {
  const records = [];
  for (const [dirName, fallbackType] of Object.entries(DIR_TYPES)) {
    const dir = path.join(bundleDir, dirName);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith(".pw.toml")) continue;
      const file = path.join(dir, entry);
      const parsed = toml.parse(fs.readFileSync(file, "utf-8"));
      // GitHub-hosted mods aren't on Modrinth; their metadata comes from [overrides].
      const githubSlug = parsed.update?.modrinth
        ? null
        : (parsed.update?.github?.slug ?? null);
      const projectId =
        parsed.update?.modrinth?.["mod-id"] ?? parsed.id ?? githubSlug;
      if (!projectId) {
        warn(`${file} has no Modrinth project id, skipping`);
        continue;
      }
      records.push({
        projectId,
        githubSlug,
        slugHint: entry.replace(/\.pw\.toml$/, ""),
        name: (githubSlug && parsed.overrides?.name) || (parsed.name ?? null),
        icon: parsed.overrides?.icon ?? null,
        description: parsed.overrides?.description ?? null,
        authors: parsed.overrides?.authors ?? null,
        side: parsed.side ?? null,
        hidden: parsed.hidden === true,
        enabled: parsed.enabled !== false,
        fallbackType,
        pwMod: parsed,
      });
    }
  }
  return records;
}

function readPack(bundleDir) {
  const packFile = path.join(bundleDir, "pack.toml");
  const parsed = fs.existsSync(packFile)
    ? toml.parse(fs.readFileSync(packFile, "utf-8"))
    : {};
  return {
    category: parsed.category ? String(parsed.category) : path.basename(bundleDir),
    enabled: parsed.enabled !== false,
  };
}

function collect() {
  const mods = new Map(); // projectId -> aggregated entry
  const allVersions = new Set();
  const allCategories = new Set();
  const allLoaders = new Set();

  const versionDirs = fs
    .readdirSync(MRPACKS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter(
      (name) =>
        !IGNORED_VERSIONS.some(
          (ignored) => ignored.toLowerCase() === name.toLowerCase()
        )
    );

  for (const versionDir of versionDirs) {
    const { minecraft, loader } = parseVersionDir(versionDir);
    allVersions.add(minecraft);
    if (loader) allLoaders.add(loader);

    const versionPath = path.join(MRPACKS_DIR, versionDir);
    for (const entry of fs.readdirSync(versionPath, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const bundleDir = path.join(versionPath, entry.name);
      const { category, enabled: packEnabled } = readPack(bundleDir);
      allCategories.add(category);

      for (const record of readBundle(bundleDir)) {
        let mod = mods.get(record.projectId);
        if (!mod) {
          mod = {
            projectId: record.projectId,
            slugHint: record.slugHint,
            githubSlug: record.githubSlug,
            icon: null,
            names: new Set(),
            descriptions: new Set(),
            authors: new Set(),
            sides: new Set(),
            categories: new Set(),
            minecraftVersions: new Set(),
            loaders: new Set(),
            fallbackType: record.fallbackType,
            hiddenEverywhere: true,
            enabledAnywhere: false,
            builds: new Map(), // "minecraft/loader/url/packwiz id" -> build
          };
          mods.set(record.projectId, mod);
        }
        if (record.githubSlug) mod.githubSlug = record.githubSlug;
        if (!mod.icon && record.icon) mod.icon = record.icon;
        if (record.name) mod.names.add(record.name);
        if (record.description) mod.descriptions.add(record.description);
        for (const author of record.authors ?? []) mod.authors.add(author);
        if (record.side) mod.sides.add(record.side);
        mod.categories.add(category);
        mod.minecraftVersions.add(minecraft);
        if (loader) mod.loaders.add(loader);
        if (!record.hidden) mod.hiddenEverywhere = false;
        if (record.enabled) mod.enabledAnywhere = true;
        const url = record.pwMod.download?.url;
        const buildKey = `${minecraft}/${loader}/${url}/${record.pwMod.id}`;
        if (url && !mod.builds.has(buildKey)) {
          mod.builds.set(buildKey, { minecraft, loader, url, pwMod: record.pwMod });
        }
        if (url && packEnabled && record.enabled) mod.builds.get(buildKey).shipped = true;
      }
    }
  }

  return {
    mods: [...mods.values()],
    versions: [...allVersions].sort(compareVersions),
    categories: [...allCategories].sort((a, b) => a.localeCompare(b)),
    loaders: [...allLoaders].sort(),
  };
}

async function fetchWithRetry(url) {
  let lastError;
  for (let attempt = 1; attempt <= FETCH_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": USER_AGENT },
      });
      if (response.ok) return await response.json();
      if (response.status !== 429 && response.status < 500) {
        throw new Error(`${response.status} ${response.statusText}`);
      }
      lastError = new Error(`${response.status} ${response.statusText}`);
    } catch (error) {
      lastError = error;
    }
    if (attempt < FETCH_ATTEMPTS) {
      const wait = Math.min(30_000, 2_000 * 2 ** (attempt - 1));
      console.log(
        `Modrinth request failed (${lastError.message}); retry ${attempt}/${FETCH_ATTEMPTS} in ${wait / 1000}s`
      );
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  throw lastError;
}

async function fetchProjects(ids) {
  const byId = new Map();
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const batch = ids.slice(i, i + BATCH_SIZE);
    const url = `${MODRINTH_API}/projects?ids=${encodeURIComponent(JSON.stringify(batch))}`;
    let projects;
    try {
      projects = await fetchWithRetry(url);
    } catch (error) {
      throw new Error(
        `Could not fetch Modrinth metadata for ${batch.length} project(s): ${error.message}`
      );
    }
    for (const project of projects) byId.set(project.id, project);
  }
  return byId;
}

async function mapLimit(items, limit, fn) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await fn(items[next++]);
  });
  await Promise.all(workers);
}

/**
 * The Fabric mod id of every jar, so the support backend can tell bundled mods
 * from ones the player added in a log's mod list. Returns false when any jar
 * an enabled pack ships couldn't be read, since the list is then incomplete.
 */
async function resolveModIds(mods) {
  const jars = new Map(); // cache key -> builds sharing that jar
  for (const mod of mods) {
    for (const build of mod.builds.values()) {
      const key = cacheKeyFor(build.pwMod);
      if (!jars.has(key)) jars.set(key, []);
      jars.get(key).push(build);
    }
  }
  let complete = true;
  await mapLimit([...jars.values()], JAR_CONCURRENCY, async (builds) => {
    const { primary, warnings: jarWarnings } = await loadMod(builds[0].pwMod);
    if (!primary && jarWarnings.some((w) => w.includes("no fabric.mod.json"))) return;
    if (typeof primary?.id !== "string" || !primary.id) {
      // Disabled builds aren't in the bundle index, so they can't make it incomplete.
      if (builds.some((build) => build.shipped)) complete = false;
      warn(
        `No mod id for ${builds[0].url}${jarWarnings.length ? `: ${jarWarnings.join("; ")}` : ""}`
      );
      return;
    }
    for (const build of builds) build.modId = primary.id;
  });
  console.log(`Read mod ids from ${jars.size} jar(s)`);
  return complete;
}

function modIdFields(mod) {
  const builds = [...mod.builds.values()]
    .sort(
      (a, b) =>
        compareVersions(a.minecraft, b.minecraft) ||
        (a.loader ?? "").localeCompare(b.loader ?? "") ||
        a.url.localeCompare(b.url)
    )
    .map((build) => ({
      minecraftVersion: build.minecraft,
      loader: build.loader,
      url: build.url,
      // The bundle .mrpack lists a file under its packwiz id, which isn't always the
      // Modrinth project id in its url (e.g. betterhurtcam), so readers match on this.
      id: build.pwMod.id ?? null,
      modIds: build.modId ? [build.modId] : [],
    }));
  const modIds = [...new Set(builds.flatMap((build) => build.modIds))].sort();
  return { modIds, builds };
}

async function main() {
  const outputFile = process.argv[2]
    ? path.resolve(process.argv[2])
    : DEFAULT_OUTPUT;

  const { mods: allMods, versions, categories, loaders } = collect();
  console.log(
    `Found ${allMods.length} unique projects across ${versions.length} Minecraft version(s)`
  );

  const mods = allMods.filter((mod) => !mod.hiddenEverywhere);
  const hiddenCount = allMods.length - mods.length;
  if (hiddenCount) console.log(`Skipping ${hiddenCount} hidden mod(s)`);

  const projects = await fetchProjects(
    mods.filter((mod) => !mod.githubSlug).map((mod) => mod.projectId)
  );
  const priorities = readPriorities(warn);
  const modIdsComplete = await resolveModIds(allMods);

  const allEntries = mods.map((mod) => {
    const project = mod.githubSlug ? null : projects.get(mod.projectId);
    const slug = project?.slug ?? mod.slugHint;
    const type = project?.project_type ?? mod.fallbackType;
    const { value: priority, matched } = priorityFor(
      { ...mod, slug },
      priorities
    );

    const modCategories = [...mod.categories].sort((a, b) =>
      a.localeCompare(b)
    );

    return {
      id: mod.projectId,
      slug,
      name: [...mod.names][0] ?? project?.title ?? slug,
      description:
        [...mod.descriptions][0] ?? project?.description ?? null,
      authors: [...mod.authors].sort((a, b) => a.localeCompare(b)),
      icon: mod.githubSlug ? mod.icon : (project?.icon_url ?? null),
      link: mod.githubSlug
        ? `https://github.com/${mod.githubSlug}`
        : `https://modrinth.com/${type}/${slug}`,
      type,
      category: modCategories[0] ?? null,
      categories: modCategories,
      side:
        mod.sides.size === 1 ? [...mod.sides][0] : mod.sides.size ? "both" : null,
      minecraftVersions: [...mod.minecraftVersions].sort(compareVersions),
      loaders: [...mod.loaders].sort(),
      priority,
      enabledByDefault: mod.enabledAnywhere,
      ...modIdFields(mod),
      // Only used for the stale-key warning below; stripped from the output.
      _priorityKey: matched,
    };
  });

  const kept = allEntries.filter((entry) => {
    if (entry.icon) return true;
    console.log(`Skipping ${entry.slug}: no icon`);
    return false;
  });
  const entries = kept.map(({ _priorityKey, ...entry }) => entry);

  const usedPriorityKeys = new Set(
    kept.map((entry) => entry._priorityKey).filter(Boolean)
  );
  for (const key of Object.keys(priorities)) {
    if (!usedPriorityKeys.has(key)) {
      warn(`mod-priority.json: "${key}" matched no mod in the feed`);
    }
  }

  entries.sort(
    (a, b) => b.priority - a.priority || a.name.localeCompare(b.name)
  );

  const keptIds = new Set(entries.map((entry) => entry.id));
  // Mods left out of the list still ship in bundles, so their ids are listed too.
  const unlisted = allMods
    .filter((mod) => !keptIds.has(mod.projectId))
    .map((mod) => ({ id: mod.projectId, ...modIdFields(mod) }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const output = {
    minecraftVersions: versions,
    loaders,
    categories,
    modIdsComplete,
    mods: entries,
    unlisted,
  };

  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, JSON.stringify(output, null, 4) + "\n");
  console.log(
    `Wrote ${entries.length} mods to ${outputFile}${warnings.length ? ` (${warnings.length} warning(s))` : ""}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
