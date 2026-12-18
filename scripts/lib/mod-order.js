"use strict";

const CARD_ID = /^[A-Za-z0-9_.:\/-]+$/;

/**
 * Card ids OneConfig may give a mod: compat layers (Mod Menu, YACL, Cloth, ukulib...) use the
 * Fabric mod id, native OneConfig mods use their config file name (usually `<id>.json`) and
 * ResourcefulConfig mods use `<id>/config`. Anything else goes in `aliases`.
 */
function cardIds(modId, aliases = {}) {
  return [modId, `${modId}.json`, `${modId}/config`, ...(aliases[modId] || [])];
}

/**
 * Mods whose jars register native OneConfig configs are checked by those config ids, every one of
 * which must be in the order; other mods pass if any id from `cardIds` is. `ignore` takes mod ids and
 * native config ids (configs that never show a card).
 *
 * @param mods Map of mod id -> { name, versions: Set<string>, configIds?: Map<string, Set<string>> }
 *   (`configIds` maps each native config id to the versions it ships in)
 * @param order lines of data/oneclient/mod-order.txt
 * @param config { aliases: {id: [cardId]}, ignore: {id: reason} }
 * @returns {{missing: {id, name, versions: string[], cards: string[]}[], stale: string[], invalid: string[]}}
 *   `stale` lists alias/ignore keys for mods and configs no longer in any pack. `invalid` lists order
 *   lines PolyPlus rejects, which makes it discard the whole order.
 */
function checkModOrder(mods, order, config) {
  // JS trim() also strips U+FEFF, which PolyPlus keeps (and then rejects the line), so keep it here too.
  const lines = order.map((l) => l.replace(/^[^\S\uFEFF]+|[^\S\uFEFF]+$/g, "")).filter(Boolean);
  const ordered = new Set(lines);
  const aliases = config.aliases || {};
  const ignore = config.ignore || {};
  const missing = [];
  const known = new Set(mods.keys());
  for (const [id, mod] of mods) {
    const configIds = mod.configIds || new Map();
    for (const c of configIds.keys()) known.add(c);
    if (id in ignore) continue;
    if (configIds.size === 0) {
      if (!cardIds(id, aliases).some((c) => ordered.has(c))) {
        missing.push({ id, name: mod.name, versions: [...mod.versions].sort(), cards: [id] });
      }
      continue;
    }
    const cards = [...configIds.keys()].filter((c) => !ordered.has(c) && !(c in ignore)).sort();
    if (cards.length === 0) continue;
    const versions = new Set(cards.flatMap((c) => [...configIds.get(c)]));
    missing.push({ id, name: mod.name, versions: [...versions].sort(), cards });
  }
  const stale = [...new Set([...Object.keys(aliases), ...Object.keys(ignore)])].filter((id) => !known.has(id));
  return {
    missing: missing.sort((a, b) => a.id.localeCompare(b.id)),
    stale: stale.sort(),
    invalid: lines.filter((l) => !CARD_ID.test(l)),
  };
}

module.exports = { cardIds, checkModOrder };
