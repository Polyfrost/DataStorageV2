"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { CHANGELOG_PATH, SECTION_ORDER, parse } = require("./modpack-changelog.js");
const {
  MRPACKS,
  collectChanges,
  versionIdsOf,
  fetchModrinthVersions,
  buildUpdateBullets,
} = require("./mod-updates.js");
const { readPriorities, priorityFor } = require("./mod-priority.js");

const ROOT = path.join(__dirname, "..", "..");
const CHANGELOG_FILE = path.relative(ROOT, CHANGELOG_PATH).split(path.sep).join("/");
const FULL_CHANGELOG_URL =
  "https://github.com/Polyfrost/DataStorageV2/blob/main/data/oneclient/MODPACK_CHANGELOG.md";
const SKYBLOCK_CATEGORY = "skyblock";
const MAX_CHARS = 1800;
const STALE_AFTER_DAYS = 14;

const UPDATE_BULLET_RE = /^- (?:Updated|Changed) /;
const BUILD_RE = /Build `([0-9a-f]{7,40})`/;
const LEGACY_BUILD_RE = /^Automated build for Minecraft [^\n]*\(([0-9a-f]{7,40})\)/;

function git(args, input) {
  return execFileSync("git", args, {
    cwd: ROOT,
    input,
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 256 * 1024 * 1024,
  });
}

function resolveCommit(ref) {
  if (!ref) return null;
  try {
    return git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).toString("utf8").trim() || null;
  } catch {
    return null;
  }
}

function buildCommitOf(changelog) {
  const text = changelog || "";
  const match = text.match(BUILD_RE) || text.match(LEGACY_BUILD_RE);
  return match ? match[1] : null;
}

function bulletsBySection(text) {
  const doc = parse(text);
  const out = new Map();
  for (const block of [doc.unreleased, ...doc.releases]) {
    if (!block) continue;
    for (const section of block.sections) {
      if (!out.has(section.name)) out.set(section.name, []);
      for (const bullet of section.bullets) out.get(section.name).push(bullet.text);
    }
  }
  return out;
}

function commitTime(commit) {
  return Number(git(["show", "-s", "--format=%ct", commit]).toString("utf8").trim()) * 1000;
}

function changelogAt(commit) {
  try {
    return git(["show", `${commit}:${CHANGELOG_FILE}`]).toString("utf8");
  } catch {
    return "";
  }
}

function compareMinecraft(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff) return diff;
  }
  return 0;
}

function knownMinecraftVersions() {
  return fs
    .readdirSync(path.join(ROOT, MRPACKS), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name.replace(/-[a-z-]+$/, ""))
    .filter((name) => /^\d+\.\d+(?:\.\d+)?$/.test(name));
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mentionsOf(text, known) {
  const found = [];
  for (const version of known) {
    const pattern = new RegExp(String.raw`(?<![\d.])${escapeRegex(version)}(?![\d]|\.\d)(\+| and (?:newer|later|up|above)| and (?:older|earlier|below))?`, "g");
    for (const match of text.matchAll(pattern)) {
      const range = match[1] || "";
      found.push({
        version,
        index: match.index,
        newer: range === "+" || /newer|later|up|above/.test(range),
        older: /older|earlier|below/.test(range),
      });
    }
  }
  return found;
}

function appliesTo(text, mc, known) {
  const mentions = mentionsOf(text, known);
  if (mentions.length === 0) return true;
  const exceptAt = text.search(/\bexcept\b/i);
  const excluded = exceptAt >= 0 ? mentions.filter((m) => m.index > exceptAt) : [];
  const included = mentions.filter((m) => !excluded.includes(m));
  if (excluded.some((m) => m.version === mc)) return false;
  if (included.length === 0) return true;
  return included.some(
    (m) =>
      m.version === mc ||
      (m.newer && compareMinecraft(mc, m.version) >= 0) ||
      (m.older && compareMinecraft(mc, m.version) <= 0)
  );
}

function writtenBullets(base, head, mc) {
  const known = knownMinecraftVersions();
  const before = new Set([...bulletsBySection(changelogAt(base)).values()].flat());
  const sections = new Map();
  for (const [name, bullets] of bulletsBySection(changelogAt(head))) {
    const fresh = bullets.filter(
      (text) => !before.has(text) && !UPDATE_BULLET_RE.test(text) && appliesTo(text, mc, known)
    );
    if (fresh.length) sections.set(name, [...new Set(fresh)]);
  }
  return sections;
}

function categoryOf(file) {
  return file.slice(MRPACKS.length + 1).split("/")[1] || "";
}

async function updateBullets(base, head, mc, includeSkyblock, exclude) {
  const changes = collectChanges(git, base, head).filter(
    (change) =>
      change.minecraft === mc &&
      (includeSkyblock || categoryOf(change.file).toLowerCase() !== SKYBLOCK_CATEGORY)
  );
  if (changes.length === 0) return [];
  let versions = new Map();
  try {
    versions = await fetchModrinthVersions(versionIdsOf(changes));
  } catch (error) {
    console.warn(`::warning::Could not read mod versions from Modrinth (${error.message}); listing updates without changelog links.`);
  }
  const priorities = readPriorities((message) => console.warn(`::warning::${message}`));
  return buildUpdateBullets(changes, versions, { priorities, priorityFor, exclude });
}

function render(sections) {
  const order = [
    ...SECTION_ORDER.filter((name) => sections.has(name)),
    ...[...sections.keys()].filter((name) => !SECTION_ORDER.includes(name)),
  ];
  const lines = [];
  let used = 0;
  let hidden = 0;
  for (const name of order) {
    const bullets = sections.get(name);
    const heading = `### ${name}`;
    let headed = false;
    for (const bullet of bullets) {
      const cost = bullet.length + 1 + (headed ? 0 : heading.length + 2);
      if (used + cost > MAX_CHARS) {
        hidden++;
        continue;
      }
      if (!headed) {
        if (lines.length) lines.push("");
        lines.push(heading);
        headed = true;
      }
      lines.push(bullet);
      used += cost;
    }
  }
  if (hidden) {
    lines.push("", `…and ${hidden} more. [Full changelog](${FULL_CHANGELOG_URL})`);
  }
  return lines.join("\n");
}

async function releaseNotes({ base, head, mc, includeSkyblock }) {
  const baseCommit = resolveCommit(base);
  const headCommit = resolveCommit(head);
  if (!baseCommit || !headCommit || baseCommit === headCommit) return "";
  if (commitTime(headCommit) - commitTime(baseCommit) > STALE_AFTER_DAYS * 86400000) {
    return `First build for Minecraft ${mc} since ${new Date(commitTime(baseCommit)).toISOString().slice(0, 10)}. [Full changelog](${FULL_CHANGELOG_URL})`;
  }
  const sections = writtenBullets(baseCommit, headCommit, mc);
  const written = [...sections.values()].flat();
  const updates = await updateBullets(baseCommit, headCommit, mc, includeSkyblock, written);
  if (updates.length) {
    sections.set("Changed", [...(sections.get("Changed") || []), ...updates]);
  }
  return render(sections);
}

module.exports = {
  buildCommitOf,
  releaseNotes,
};
