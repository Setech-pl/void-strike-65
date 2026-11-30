#!/usr/bin/env node
// VS65-153 analysis helper: symbol sizes inside one link.
//
// Reads a ca65 .lbl file (sorted labels as emitted by the build) and prints,
// for symbols inside an address window, the byte span from each symbol to the
// next one in address order. A span is an upper bound of the routine/table
// size (the next symbol may be a local label inside the same routine); it is
// a measurement of the gap, and an ESTIMATE of the routine's own size.
//
// Usage:
//   node tools/vs65-153-symbol-sizes.mjs <file.lbl> <lo-hex> <hi-hex> [filter-regex]
// Example:
//   node tools/vs65-153-symbol-sizes.mjs build/void-strike-65.lbl 2000 316F

import fs from "node:fs";

const [file, loHex, hiHex, filter] = process.argv.slice(2);
if (!file || !loHex || !hiHex) {
  console.error("usage: vs65-153-symbol-sizes.mjs <file.lbl> <lo-hex> <hi-hex> [filter-regex]");
  process.exit(2);
}
const lo = parseInt(loHex, 16);
const hi = parseInt(hiHex, 16);
const re = filter ? new RegExp(filter, "i") : null;

const syms = [];
for (const line of fs.readFileSync(file, "utf8").split("\n")) {
  const mt = line.match(/^al ([0-9A-Fa-f]{6}) \.(.+)$/);
  if (!mt) continue;
  const addr = parseInt(mt[1], 16);
  if (addr < lo || addr > hi) continue;
  syms.push({ addr, name: mt[2] });
}
syms.sort((a, b) => a.addr - b.addr || a.name.localeCompare(b.name));

// Keep only named (non-local-numbered) symbols for the "routine" view when
// filtering, but compute spans against every symbol so gaps stay real.
const rows = [];
for (let i = 0; i < syms.length; i++) {
  const next = syms[i + 1];
  const span = (next ? next.addr : hi + 1) - syms[i].addr;
  rows.push({ ...syms[i], span });
}
const shown = re ? rows.filter(r => re.test(r.name)) : rows;
for (const r of shown) {
  console.log(`$${r.addr.toString(16).padStart(4, "0")}  ${String(r.span).padStart(5)}  ${r.name}`);
}
console.log(`-- ${shown.length} of ${rows.length} symbols in $${lo.toString(16)}-$${hi.toString(16)}`);
