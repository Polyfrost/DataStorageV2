"use strict";

function checkSkyBlockTags({ clusters }, { versions }) {
  const errors = [];
  for (const cluster of clusters) {
    const major = cluster.major_version;
    for (const entry of cluster.entries) {
      // Match the launcher's tag inheritance and old/new Minecraft version formats.
      if (!(entry.tags ?? cluster.tags ?? []).includes("SkyBlock")) continue;
      const parts = major < 26 ? [1, major, entry.minor_version] : [major, entry.minor_version];
      if (entry.patch_version != null) parts.push(entry.patch_version);
      const version = parts.join(".");
      const loader = entry.loader;
      const expected = `/oneclient/bundles/stable/skyblock-${version}-${loader}.mrpack`;
      if (!versions[version]?.[loader]?.some(bundle => bundle.path === expected)) {
        errors.push(`${version} (${loader}): SkyBlock tag has no matching stable bundle`);
      }
    }
  }
  return errors;
}

module.exports = { checkSkyBlockTags };
