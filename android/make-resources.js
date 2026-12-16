'use strict';

/*
 * Builds the compiled resource table (resources.arsc) without aapt2.
 * It contains a single resource: mipmap/ic_launcher (0x7f010000), with one
 * PNG per screen density taken from android/res/mipmap-<density>/ic_launcher.png.
 *
 * Usage: node android/make-resources.js <output-resources.arsc>
 */

const fs = require('fs');
const path = require('path');

const PKG_ID = 0x7f;
const PKG_NAME = 'io.github.reza11ta.myspace';
const TYPE_ID = 1;            // mipmap
const ENTRY_KEY = 'ic_launcher';

// density value (dpi) -> file path inside the APK, in the same order as in the table
const ICONS = [
  [160, 'res/mipmap-mdpi/ic_launcher.png'],
  [240, 'res/mipmap-hdpi/ic_launcher.png'],
  [320, 'res/mipmap-xhdpi/ic_launcher.png'],
  [480, 'res/mipmap-xxhdpi/ic_launcher.png'],
  [640, 'res/mipmap-xxxhdpi/ic_launcher.png']
];

/* UTF-16 string pool (same layout as in make-manifest.js) */
function stringPool(strings) {
  const parts = [];
  let dataLen = 0;
  for (const s of strings) {
    const b = Buffer.alloc(2 + s.length * 2 + 2);
    b.writeUInt16LE(s.length, 0);
    for (let i = 0; i < s.length; i++) b.writeUInt16LE(s.charCodeAt(i), 2 + i * 2);
    b.writeUInt16LE(0, 2 + s.length * 2);
    parts.push(b);
    dataLen += b.length;
  }
  const pad = (4 - (dataLen % 4)) % 4;
  if (pad) { parts.push(Buffer.alloc(pad)); dataLen += pad; }

  const stringsStart = 28 + strings.length * 4;
  const total = stringsStart + dataLen;
  const out = Buffer.alloc(total);
  out.writeUInt16LE(0x0001, 0);
  out.writeUInt16LE(28, 2);
  out.writeUInt32LE(total, 4);
  out.writeUInt32LE(strings.length, 8);
  out.writeUInt32LE(0, 12);
  out.writeUInt32LE(0, 16);
  out.writeUInt32LE(stringsStart, 20);
  out.writeUInt32LE(0, 24);
  let off = 0;
  parts.forEach((p, i) => {
    if (i < strings.length) out.writeUInt32LE(off, 28 + i * 4);
    p.copy(out, stringsStart + off);
    off += p.length;
  });
  return out;
}

/* ResTable_typeSpec: one type with one entry */
function typeSpecChunk() {
  const b = Buffer.alloc(20);
  b.writeUInt16LE(0x0202, 0);
  b.writeUInt16LE(16, 2);
  b.writeUInt32LE(20, 4);
  b.writeUInt8(TYPE_ID, 8);
  b.writeUInt8(0, 9);
  b.writeUInt16LE(0, 10);
  b.writeUInt32LE(1, 12);        // entryCount
  b.writeUInt32LE(0, 16);        // config flags for entry 0
  return b;
}

/* ResTable_type for one density: entry 0 -> string value index in the global pool */
function typeChunk(density, valueIndex) {
  const configSize = 28;
  const headerSize = 20 + configSize;      // 48
  const entriesStart = headerSize + 4;     // one uint32 offset
  const size = entriesStart + 16;          // ResTable_entry (8) + Res_value (8)
  const b = Buffer.alloc(size);

  b.writeUInt16LE(0x0201, 0);
  b.writeUInt16LE(headerSize, 2);
  b.writeUInt32LE(size, 4);
  b.writeUInt8(TYPE_ID, 8);
  b.writeUInt8(0, 9);
  b.writeUInt16LE(0, 10);
  b.writeUInt32LE(1, 12);                  // entryCount
  b.writeUInt32LE(entriesStart, 16);

  // ResTable_config (28 bytes), only size + density are set
  b.writeUInt32LE(configSize, 20);
  b.writeUInt16LE(density, 20 + 14);

  // entry offsets (relative to entriesStart)
  b.writeUInt32LE(0, 48);

  // ResTable_entry
  b.writeUInt16LE(8, 52);
  b.writeUInt16LE(0, 54);
  b.writeUInt32LE(0, 56);                  // key index -> "ic_launcher"
  // Res_value
  b.writeUInt16LE(8, 60);
  b.writeUInt8(0, 62);
  b.writeUInt8(0x03, 63);                  // TYPE_STRING
  b.writeUInt32LE(valueIndex, 64);
  return b;
}

function packageChunk(globalValueIndexByDensity) {
  const typePool = stringPool(['mipmap']);
  const keyPool = stringPool([ENTRY_KEY]);

  const tails = [typeSpecChunk()];
  for (const [density] of ICONS) tails.push(typeChunk(density, globalValueIndexByDensity.get(density)));

  const headerSize = 288;
  const typeStringsOffset = headerSize;
  const keyStringsOffset = typeStringsOffset + typePool.length;
  const total = keyStringsOffset + keyPool.length + tails.reduce((n, b) => n + b.length, 0);

  const head = Buffer.alloc(headerSize);
  head.writeUInt16LE(0x0200, 0);
  head.writeUInt16LE(headerSize, 2);
  head.writeUInt32LE(total, 4);
  head.writeUInt32LE(PKG_ID, 8);
  for (let i = 0; i < PKG_NAME.length && i < 127; i++) head.writeUInt16LE(PKG_NAME.charCodeAt(i), 12 + i * 2);
  head.writeUInt32LE(typeStringsOffset, 268);
  head.writeUInt32LE(1, 272);              // lastPublicType
  head.writeUInt32LE(keyStringsOffset, 276);
  head.writeUInt32LE(1, 280);              // lastPublicKey
  head.writeUInt32LE(0, 284);              // typeIdOffset

  return Buffer.concat([head, typePool, keyPool, ...tails]);
}

const poolStrings = ICONS.map(([, file]) => file);
const globalPool = stringPool(poolStrings);
const indexByDensity = new Map(ICONS.map(([density, file], i) => [density, i]));
const pkg = packageChunk(indexByDensity);

const head = Buffer.alloc(12);
head.writeUInt16LE(0x0002, 0);
head.writeUInt16LE(12, 2);
head.writeUInt32LE(12 + globalPool.length + pkg.length, 4);
head.writeUInt32LE(1, 8);

const table = Buffer.concat([head, globalPool, pkg]);

const outPath = process.argv[2] || path.join(__dirname, 'build', 'resources.arsc');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, table);
console.log('wrote ' + outPath + ' (' + table.length + ' bytes)');