"use strict";

/**
 * Reads the ids of native OneConfig configs straight out of a mod jar's bytecode. A config's id is
 * the first argument its class passes to `Config(String id, ...)`, and that id is the mod card's id.
 * Mods that only support OneConfig optionally (no fabric.mod.json dependency) are found too.
 */

const unzipper = require("unzipper");

const CONFIG_CLASS = "org/polyfrost/oneconfig/api/config/v1/Config";
const ACC_ABSTRACT = 0x0400;

/** Instruction lengths for opcodes that are not 1 byte long; switches and `wide` are handled inline. */
const OPCODE_LENGTHS = new Uint8Array(256).fill(1);
for (const op of [0x10, 0x12, 0x15, 0x16, 0x17, 0x18, 0x19, 0x36, 0x37, 0x38, 0x39, 0x3a, 0xa9, 0xbc]) OPCODE_LENGTHS[op] = 2;
for (let op = 0x99; op <= 0xa8; op++) OPCODE_LENGTHS[op] = 3;
for (let op = 0xb2; op <= 0xb8; op++) OPCODE_LENGTHS[op] = 3;
for (const op of [0x11, 0x13, 0x14, 0x84, 0xbb, 0xbd, 0xc0, 0xc1, 0xc6, 0xc7]) OPCODE_LENGTHS[op] = 3;
OPCODE_LENGTHS[0xc5] = 4;
for (const op of [0xb9, 0xba, 0xc8, 0xc9]) OPCODE_LENGTHS[op] = 5;

/** aconst_null, iconst_*, bipush, sipush, ldc, ldc_w, aload, aload_0..3, getstatic, invokespecial */
const LEAVES_STACK = new Set([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x10, 0x11, 0x12, 0x13, 0x19, 0x2a, 0x2b, 0x2c, 0x2d, 0xb2, 0xb7]);

function parseClass(buf) {
  let p = 8;
  const u1 = () => buf[p++];
  const u2 = () => ((p += 2), buf.readUInt16BE(p - 2));
  const u4 = () => ((p += 4), buf.readUInt32BE(p - 4));

  const count = u2();
  const pool = new Array(count);
  for (let i = 1; i < count; i++) {
    const tag = u1();
    switch (tag) {
      case 1: {
        const len = u2();
        pool[i] = { tag, text: buf.toString("utf8", p, p + len) };
        p += len;
        break;
      }
      case 7: case 8: case 16: case 19: case 20:
        pool[i] = { tag, a: u2() };
        break;
      case 15:
        p += 3;
        break;
      case 3: case 4:
        p += 4;
        break;
      case 9: case 10: case 11: case 12: case 17: case 18:
        pool[i] = { tag, a: u2(), b: u2() };
        break;
      case 5: case 6:
        p += 8;
        i++;
        break;
      default:
        throw new Error(`unknown constant pool tag ${tag}`);
    }
  }
  const utf = (i) => pool[i]?.text;
  const className = (i) => utf(pool[i]?.a);

  const access = u2();
  const name = className(u2());
  const superName = className(u2());
  const interfaces = u2();
  p += 2 * interfaces;
  const skipMembers = (onMember) => {
    for (let n = u2(); n > 0; n--) {
      const member = { name: utf((p += 2, u2())), code: null };
      p += 2;
      for (let a = u2(); a > 0; a--) {
        const attr = utf(u2());
        const len = u4();
        if (attr === "Code") member.code = buf.subarray(p + 8, p + 8 + buf.readUInt32BE(p + 4));
        p += len;
      }
      onMember?.(member);
    }
  };
  skipMembers();
  const constructors = [];
  skipMembers((m) => m.name === "<init>" && m.code && constructors.push(m.code));

  return { name, superName, abstract: (access & ACC_ABSTRACT) !== 0, constructors, pool, utf, className };
}

/**
 * The string a constructor passes as the first argument of its `super(...)` call: the instruction right
 * after `aload_0` must be an `ldc` that the next instruction leaves alone (it pushes the next argument or
 * is the `super` call). `undefined` when it delegates to `this(...)`, `null` when the id is computed at
 * runtime.
 */
function superFirstArg(cls, code) {
  if (code[0] !== 0x2a) return null;
  let firstArg = null;
  const op1 = code[1];
  if (op1 === 0x12 || op1 === 0x13) {
    const c = cls.pool[op1 === 0x12 ? code[2] : code.readUInt16BE(2)];
    if (c?.tag === 8 && LEAVES_STACK.has(code[1 + OPCODE_LENGTHS[op1]])) firstArg = cls.utf(c.a);
  }
  let pc = 0;
  while (pc < code.length) {
    const op = code[pc];
    if (op === 0xb7) {
      const ref = cls.pool[code.readUInt16BE(pc + 1)];
      const nat = cls.pool[ref.b];
      if (cls.utf(nat.a) === "<init>") {
        const owner = cls.className(ref.a);
        if (owner === cls.superName) return firstArg;
        if (owner === cls.name) return undefined;
      }
    }
    if (op === 0xaa || op === 0xab) {
      const base = (pc + 4) & ~3;
      pc = op === 0xaa
        ? base + 12 + 4 * (code.readInt32BE(base + 8) - code.readInt32BE(base + 4) + 1)
        : base + 8 + 8 * code.readInt32BE(base + 4);
    } else if (op === 0xc4) {
      pc += code[pc + 1] === 0x84 ? 6 : 4;
    } else {
      pc += OPCODE_LENGTHS[op];
    }
  }
  return null;
}

/**
 * @param buf the jar's bytes
 * @returns {Promise<{ids: string[], unreadable: string[]}>} config ids, and concrete config classes whose
 *   id is computed at runtime and so could not be read
 */
async function configIdsFromJar(buf) {
  const files = (await unzipper.Open.buffer(buf)).files.filter((f) => f.path.endsWith(".class") && !f.path.startsWith("META-INF/"));
  const buffers = [];
  for (const f of files) {
    const bytes = await f.buffer();
    if (bytes.length > 8 && bytes.readUInt32BE(0) === 0xcafebabe) buffers.push(bytes);
  }
  if (!buffers.some((b) => b.includes(CONFIG_CLASS, 0, "latin1"))) return { ids: [], unreadable: [] };

  const classes = new Map();
  for (const bytes of buffers) {
    try {
      const cls = parseClass(bytes);
      classes.set(cls.name, cls);
    } catch {}
  }

  // configs may extend a base class of their own that extends Config
  const isConfig = (name, seen = new Set()) =>
    name === CONFIG_CLASS || (!seen.has(name) && classes.has(name) && isConfig(classes.get(name).superName, seen.add(name)));

  const ids = new Set();
  const unreadable = [];
  for (const cls of classes.values()) {
    if (cls.abstract || !isConfig(cls.superName)) continue;
    const found = cls.constructors.map((code) => superFirstArg(cls, code)).filter((id) => id !== undefined);
    if (found.length === 0 || found.includes(null)) unreadable.push(cls.name.replace(/\//g, "."));
    for (const id of found) if (id) ids.add(id);
  }
  return { ids: [...ids].sort(), unreadable: unreadable.sort() };
}

module.exports = { configIdsFromJar };
