const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { setTimeout: sleep } = require("timers/promises");
const { unzipSync, zipSync } = require("fflate");
const { buildCommitOf, releaseNotes } = require("./lib/release-notes.js");

const API = "https://api.modrinth.com/v2";
const USER_AGENT =
  "Polyfrost/DataStorageV2 (github.com/Polyfrost/DataStorageV2) modrinth-publisher";

const GENERATED_DIR =
  process.argv[2] ||
  path.join(
    __dirname,
    "..",
    "data",
    "oneclient",
    "bundles",
    "generated"
  );

const TOKEN = process.env.MODRINTH_TOKEN;
const LOADER = "fabric";

const VERSION_PREFIX = "v2.0.";
const PATCH_RE = new RegExp(
  `^${VERSION_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\d+)$`
);
const COMMIT = process.env.GITHUB_SHA;

const INDEX_NAME = "modrinth.index.json";

const VERSION_IDS_FILE = path.join(GENERATED_DIR, "..", "modrinth-versions.json");

const CONTENT_MARKER = (digest) => `Content SHA-1: \`${digest}\``;
const CONTENT_MARKER_RE = /Content SHA-1: `([0-9a-f]{40})`/g;

const IGNORED_MC = new Set(["1.8.9-ornithe"]);

const ENVIRONMENT = "client_only";

const PROJECTS = [
  {
    prefix: "oneclient-skyblock-",
    projectId: process.env.MODRINTH_SKYBLOCK_PROJECT_ID,
    displayName: "OneClient (SkyBlock)",
    includesSkyblock: true,
  },
  {
    prefix: "oneclient-",
    projectId: process.env.MODRINTH_MODPACK_PROJECT_ID,
    displayName: "OneClient",
    releasesChangelog: true,
  },
];

function sha1(buffer) {
  return crypto.createHash("sha1").update(buffer).digest("hex");
}

function withVersionId(buffer, versionId) {
  const entries = unzipSync(new Uint8Array(buffer));
  if (!entries[INDEX_NAME]) {
    throw new Error(`${INDEX_NAME} not found in mrpack`);
  }
  const index = JSON.parse(Buffer.from(entries[INDEX_NAME]).toString("utf8"));
  index.versionId = versionId;
  entries[INDEX_NAME] = new Uint8Array(
    Buffer.from(JSON.stringify(index, null, 2))
  );
  return Buffer.from(zipSync(entries));
}

const MAX_ATTEMPTS = 5;

async function api(pathname, options = {}) {
  const method = options.method || "GET";
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}${pathname}`, {
      ...options,
      headers: {
        Authorization: TOKEN,
        "User-Agent": USER_AGENT,
        ...(options.headers || {}),
      },
    });
    if (res.ok) return res;
    const body = await res.text().catch(() => "");
    // Modrinth's database intermittently deadlocks while inserting versions.
    // The transaction is rolled back, so the request is safe to repeat.
    if (attempt < MAX_ATTEMPTS && body.includes("deadlock detected")) {
      console.log(
        `  ${method} ${pathname} hit a Modrinth database deadlock; retrying (${attempt}/${MAX_ATTEMPTS - 1})`
      );
      await sleep(attempt * 2000);
      continue;
    }
    throw new Error(
      `Modrinth API ${method} ${pathname} -> ${res.status} ${res.statusText}\n${body}`
    );
  }
}

async function projectState(projectId) {
  const res = await api(`/project/${projectId}/version`);
  const versions = await res.json();
  const contentHashes = new Map();
  const builds = new Map();
  let maxPatch = -1;
  const newestFirst = [...versions].sort(
    (a, b) => Date.parse(b.date_published) - Date.parse(a.date_published)
  );
  for (const version of newestFirst) {
    for (const match of (version.changelog || "").matchAll(CONTENT_MARKER_RE)) {
      if (!contentHashes.has(match[1])) contentHashes.set(match[1], version.id);
    }
    const match = version.version_number?.match(PATCH_RE);
    if (match) maxPatch = Math.max(maxPatch, Number(match[1]));
    const commit = buildCommitOf(version.changelog);
    for (const mc of version.game_versions || []) {
      if (!builds.has(mc)) builds.set(mc, commit);
    }
  }
  return { contentHashes, builds, nextPatch: maxPatch + 1 };
}

async function changelogFor({ project, mc, previousBuild, contentSha1 }) {
  let notes = "";
  try {
    notes = await releaseNotes({
      base: previousBuild,
      head: COMMIT || "HEAD",
      mc,
      includeSkyblock: project.includesSkyblock === true,
    });
  } catch (error) {
    console.warn(`::warning::Could not build release notes for ${project.displayName} ${mc} (${error.message}); publishing without them.`);
  }
  const footer = COMMIT
    ? `Build \`${COMMIT.slice(0, 12)}\` · ${CONTENT_MARKER(contentSha1)}`
    : CONTENT_MARKER(contentSha1);
  const body = notes || `Automated build for Minecraft ${mc}.`;
  return `${body}\n\n${footer}`;
}

async function createVersion({
  projectId,
  displayName,
  mc,
  file,
  versionNumber,
  changelog,
}) {
  const metadata = {
    name: `${displayName} ${versionNumber} (${mc})`,
    version_number: versionNumber,
    changelog,
    dependencies: [],
    game_versions: [mc],
    version_type: "release",
    loaders: [LOADER],
    environment: ENVIRONMENT,
    featured: false,
    project_id: projectId,
    file_parts: ["file"],
    primary_file: "file",
  };

  const form = new FormData();
  form.append("data", JSON.stringify(metadata));
  form.append(
    "file",
    new Blob([file.buffer], { type: "application/x-modrinth-modpack+zip" }),
    file.name
  );

  const res = await api("/version", { method: "POST", body: form });
  console.log(`  published ${displayName} ${mc} (${versionNumber})`);
  return (await res.json()).id;
}

function classify(filename) {
  if (!filename.endsWith(".mrpack")) return null;
  for (const project of PROJECTS) {
    if (filename.startsWith(project.prefix)) {
      const rest = filename.slice(
        project.prefix.length,
        -".mrpack".length
      );
      const mc = rest.replace(new RegExp(`-${LOADER}$`), "");
      return { project, mc };
    }
  }
  return null;
}

async function main() {
  fs.rmSync(VERSION_IDS_FILE, { force: true });
  if (!TOKEN) {
    console.log("MODRINTH_TOKEN not set; skipping Modrinth publish.");
    return;
  }
  if (!fs.existsSync(GENERATED_DIR)) {
    console.log(`No generated dir at ${GENERATED_DIR}; nothing to publish.`);
    return;
  }

  const files = fs
    .readdirSync(GENERATED_DIR)
    .filter((f) => f.endsWith(".mrpack"))
    .sort();

  const byProject = new Map();
  for (const filename of files) {
    const classified = classify(filename);
    if (!classified) continue;
    const { project, mc } = classified;
    if (IGNORED_MC.has(mc)) continue; // explicitly excluded version
    if (!project.projectId) continue; // project not configured
    if (!byProject.has(project)) byProject.set(project, []);
    byProject.get(project).push({ filename, mc });
  }

  if (byProject.size === 0) {
    console.log(
      "No configured projects matched the generated packs; nothing to publish."
    );
    return;
  }

  let releasedVersion = null;
  const versionIds = {};

  for (const [project, entries] of byProject) {
    console.log(`Project ${project.displayName} (${project.projectId}):`);
    const { contentHashes, builds, nextPatch } = await projectState(project.projectId);
    const versionNumber = `${VERSION_PREFIX}${nextPatch}`;

    for (const { filename, mc } of entries) {
      const buffer = fs.readFileSync(path.join(GENERATED_DIR, filename));
      const contentSha1 = sha1(buffer);
      if (contentHashes.has(contentSha1)) {
        console.log(`  up to date: ${mc} (${filename})`);
        if (project.releasesChangelog) versionIds[mc] = contentHashes.get(contentSha1);
        continue;
      }
      const versionId = await createVersion({
        projectId: project.projectId,
        displayName: project.displayName,
        mc,
        file: { buffer: withVersionId(buffer, versionNumber), name: filename },
        versionNumber,
        changelog: await changelogFor({
          project,
          mc,
          previousBuild: builds.get(mc),
          contentSha1,
        }),
      });
      if (project.releasesChangelog) {
        releasedVersion = versionNumber;
        versionIds[mc] = versionId;
      }
    }
  }

  fs.writeFileSync(VERSION_IDS_FILE, JSON.stringify(versionIds, null, 2) + "\n");

  if (releasedVersion && process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${releasedVersion}\n`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
