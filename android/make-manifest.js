'use strict';

/*
 * Builds the compiled (binary XML) AndroidManifest.xml without aapt2.
 * Usage: node android/make-manifest.js <output-android-manifest.xml>
 *
 * The manifest uses no app resources (label is a literal string and the theme
 * is a framework resource), so no resources.arsc is needed.
 */

const fs = require('fs');
const path = require('path');

const NS_ANDROID = 'http://schemas.android.com/apk/res/android';

// android.R.attr resource ids (framework attributes used below)
const ATTR_IDS = {
  theme: 0x01010000,
  label: 0x01010001,
  icon: 0x01010002,
  name: 0x01010003,
  exported: 0x01010010,
  launchMode: 0x0101001d,
  configChanges: 0x0101001f,
  versionCode: 0x0101021b,
  versionName: 0x0101021c,
  minSdkVersion: 0x0101020c,
  windowSoftInputMode: 0x0101022b,
  targetSdkVersion: 0x01010270,
  allowBackup: 0x01010280,
  hardwareAccelerated: 0x010102d3,
  supportsRtl: 0x010103af,
  roundIcon: 0x0101052c
};

const THEME_MATERIAL_NO_ACTION_BAR = 0x0103022e;   // android:style/Theme.Material.NoActionBar

const str = v => ({ type: 0x03, value: v });
const int = v => ({ type: 0x10, value: v });
const hex = v => ({ type: 0x11, value: v });
const bool = v => ({ type: 0x12, value: v ? 0xffffffff : 0 });
const ref = id => ({ type: 0x01, value: id });

const tree = {
  name: 'manifest',
  attrs: [
    { name: 'package', ns: false, val: str('io.github.reza11ta.myspace') },
    { name: 'versionCode', ns: true, val: int(1) },
    { name: 'versionName', ns: true, val: str('1.0.0') }
  ],
  children: [
    { name: 'uses-sdk', attrs: [
      { name: 'minSdkVersion', ns: true, val: int(23) },
      { name: 'targetSdkVersion', ns: true, val: int(34) }
    ] },
    { name: 'application', attrs: [
      { name: 'label', ns: true, val: str('My Space') },
      { name: 'icon', ns: true, val: ref(0x7f010000) },
      { name: 'roundIcon', ns: true, val: ref(0x7f010000) },
      { name: 'allowBackup', ns: true, val: bool(true) },
      { name: 'hardwareAccelerated', ns: true, val: bool(true) },
      { name: 'supportsRtl', ns: true, val: bool(true) },
      { name: 'theme', ns: true, val: ref(THEME_MATERIAL_NO_ACTION_BAR) }
    ], children: [
      { name: 'activity', attrs: [
        { name: 'name', ns: true, val: str('.MainActivity') },
        { name: 'exported', ns: true, val: bool(true) },
        { name: 'launchMode', ns: true, val: int(2) },
        { name: 'configChanges', ns: true, val: hex(0xfa0) },
        { name: 'windowSoftInputMode', ns: true, val: hex(0x10) }
      ], children: [
        { name: 'intent-filter', attrs: [], children: [
          { name: 'action', attrs: [{ name: 'name', ns: true, val: str('android.intent.action.MAIN') }] },
          { name: 'category', attrs: [{ name: 'name', ns: true, val: str('android.intent.category.LAUNCHER') }] }
        ] }
      ] }
    ] }
  ]
};

/* ---- string pool ---- */
const attrNames = Object.keys(ATTR_IDS).sort((a, b) => ATTR_IDS[a] - ATTR_IDS[b]);
const pool = [];
const index = new Map();
const addStr = s => {
  if (!index.has(s)) { index.set(s, pool.length); pool.push(s); }
  return index.get(s);
};

attrNames.forEach(addStr);              // first: attribute names that have resource ids
const resourceMap = attrNames.map(n => ATTR_IDS[n]);
addStr(NS_ANDROID);

(function collect(node) {
  addStr(node.name);
  for (const a of node.attrs || []) {
    addStr(a.name);
    if (a.val.type === 0x03) addStr(a.val.value);
  }
  (node.children || []).forEach(collect);
})(tree);

function buildStringPool(strings) {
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

  const headerSize = 28;
  const offsetsLen = strings.length * 4;
  const stringsStart = headerSize + offsetsLen;
  const total = stringsStart + dataLen;
  const out = Buffer.alloc(total);
  out.writeUInt16LE(0x0001, 0);
  out.writeUInt16LE(headerSize, 2);
  out.writeUInt32LE(total, 4);
  out.writeUInt32LE(strings.length, 8);
  out.writeUInt32LE(0, 12);              // styleCount
  out.writeUInt32LE(0, 16);              // flags (UTF-16)
  out.writeUInt32LE(stringsStart, 20);
  out.writeUInt32LE(0, 24);              // stylesStart
  let off = 0;
  parts.forEach((p, i) => {
    if (i < strings.length) out.writeUInt32LE(off, 28 + i * 4);
    p.copy(out, stringsStart + off);
    off += p.length;
  });
  return out;
}

function buildResourceMap(ids) {
  const out = Buffer.alloc(8 + ids.length * 4);
  out.writeUInt16LE(0x0180, 0);
  out.writeUInt16LE(8, 2);
  out.writeUInt32LE(out.length, 4);
  ids.forEach((id, i) => out.writeUInt32LE(id >>> 0, 8 + i * 4));
  return out;
}

function startElement(node) {
  const attrs = node.attrs || [];
  const size = 16 + 20 + attrs.length * 20;
  const b = Buffer.alloc(size);
  b.writeUInt16LE(0x0102, 0);
  b.writeUInt16LE(16, 2);
  b.writeUInt32LE(size, 4);
  b.writeUInt32LE(1, 8);                 // line number
  b.writeUInt32LE(0xffffffff, 12);        // comment
  b.writeUInt32LE(0xffffffff, 16);        // element namespace (none)
  b.writeUInt32LE(index.get(node.name), 20);
  b.writeUInt16LE(20, 24);                // attributeStart
  b.writeUInt16LE(20, 26);                // attributeSize
  b.writeUInt16LE(attrs.length, 28);
  b.writeUInt16LE(0, 30);                 // idIndex
  b.writeUInt16LE(0, 32);                 // classIndex
  b.writeUInt16LE(0, 34);                 // styleIndex

  attrs.forEach((a, i) => {
    const p = 36 + i * 20;
    const ns = a.ns ? index.get(NS_ANDROID) : 0xffffffff;
    b.writeUInt32LE(ns >>> 0, p);
    b.writeUInt32LE(index.get(a.name), p + 4);
    let raw = 0xffffffff;
    let type = a.val.type;
    let data = a.val.value;
    if (type === 0x03) { data = index.get(a.val.value); raw = data; }
    b.writeUInt32LE(raw >>> 0, p + 8);
    b.writeUInt16LE(8, p + 12);
    b.writeUInt8(0, p + 14);
    b.writeUInt8(type, p + 15);
    b.writeUInt32LE(data >>> 0, p + 16);
  });
  return b;
}

function endElement(node) {
  const b = Buffer.alloc(24);
  b.writeUInt16LE(0x0103, 0);
  b.writeUInt16LE(16, 2);
  b.writeUInt32LE(24, 4);
  b.writeUInt32LE(1, 8);
  b.writeUInt32LE(0xffffffff, 12);
  b.writeUInt32LE(0xffffffff, 16);
  b.writeUInt32LE(index.get(node.name), 20);
  return b;
}

const chunks = [buildStringPool(pool), buildResourceMap(resourceMap)];
(function emit(node) {
  chunks.push(startElement(node));
  (node.children || []).forEach(emit);
  chunks.push(endElement(node));
})(tree);

const body = Buffer.concat(chunks);
const file = Buffer.alloc(8 + body.length);
file.writeUInt16LE(0x0003, 0);
file.writeUInt16LE(8, 2);
file.writeUInt32LE(file.length, 4);
body.copy(file, 8);

const outPath = process.argv[2] || path.join(__dirname, 'build', 'AndroidManifest.xml');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, file);
console.log('wrote ' + outPath + ' (' + file.length + ' bytes, ' + pool.length + ' strings)');