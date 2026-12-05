"use strict";

/**
 * Card ids OneConfig may give a mod: compat layers (Mod Menu, YACL, Cloth, ukulib...) use the
 * Fabric mod id, native OneConfig mods use their config file name (usually `<id>.json`) and
 * ResourcefulConfig mods use `<id>/config`. Anything else goes in `aliases`.
 */
function cardIds(modId, aliases = {}) {
  return [modId, `${modId}.json`, `${modId}/config`, ...(aliases[modId] || [])];
}

/**
 * @param mods Map of mod id -> { name, versions: Set<string> }
 * @param order lines of PolyPlus's mod-order
 * @param config { aliases: {id: [cardId]}, ignore: {id: reason} }
 * @returns {{missing: {id, name, versions: string[]}[], stale: string[]}}
 *   `stale` lists alias/ignore keys for mods no longer in any pack.
 */
function checkModOrder(mods, order, config) {
  const ordered = new Set(order.map((l) => l.trim()).filter(Boolean));
  const aliases = config.aliases || {};
  const ignore = config.ignore || {};
  const missing = [];
  for (const [id, mod] of mods) {
    if (id in ignore) continue;
    if (cardIds(id, aliases).some((c) => ordered.has(c))) continue;
    missing.push({ id, name: mod.name, versions: [...mod.versions].sort() });
  }
  const stale = [...new Set([...Object.keys(aliases), ...Object.keys(ignore)])].filter((id) => !mods.has(id));
  return { missing: missing.sort((a, b) => a.id.localeCompare(b.id)), stale: stale.sort() };
}

module.exports = { cardIds, checkModOrder };
