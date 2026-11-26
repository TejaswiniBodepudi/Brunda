import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

const ROOT = path.resolve(import.meta.dirname, '..');

function loadTsExport(relPath, exportName) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  const fn = new vm.Script(transpiled.outputText, { filename: fullPath });
  fn.runInNewContext({ exports: mod.exports, module: mod });
  return mod.exports[exportName];
}

function flatten(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flatten(v, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

const en = loadTsExport('lib/i18n/en.ts', 'en');
const te = loadTsExport('lib/i18n/te.ts', 'te');

const enFlat = flatten(en);
const teFlat = flatten(te);

const errors = [];

const enKeys = new Set(Object.keys(enFlat));
const teKeys = new Set(Object.keys(teFlat));

for (const k of enKeys) {
  if (!teKeys.has(k)) errors.push(`Missing key in te.ts: ${k}`);
}
for (const k of teKeys) {
  if (!enKeys.has(k)) errors.push(`Extra key in te.ts missing in en.ts: ${k}`);
}

const teluguRegex = /[\u0C00-\u0C7F]/;
const devCopyRegex = /\b(Django|Server Calculated|Simple daily workspace|Phase 1|Interactive UI Preview)\b/i;

for (const [k, v] of Object.entries(enFlat)) {
  if (typeof v !== 'string' || !v.trim()) {
    errors.push(`Empty value in en.ts at ${k}`);
    continue;
  }
  if (k !== 'nav.languageLabel' && teluguRegex.test(v)) {
    errors.push(`Unexpected Telugu script in en.ts at ${k}: ${v}`);
  }
  if (devCopyRegex.test(v)) {
    errors.push(`Developer-style copy found in en.ts at ${k}: ${v}`);
  }
}

for (const [k, v] of Object.entries(teFlat)) {
  if (typeof v !== 'string' || !v.trim()) {
    errors.push(`Empty value in te.ts at ${k}`);
    continue;
  }
  if (devCopyRegex.test(v)) {
    errors.push(`Developer-style copy found in te.ts at ${k}: ${v}`);
  }
}

if (errors.length > 0) {
  console.error(`i18n parity check FAILED (${errors.length} issues):`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`i18n parity check PASSED: ${enKeys.size} keys matched 100% between en.ts and te.ts.`);
