/**
 * Metro web export serves the bundle as a classic script (no type="module").
 * Some dependencies (e.g. zustand devtools middleware) still contain `import.meta`,
 * which throws at parse time. Replace with a minimal Vite-compatible shape.
 *
 * Run after: expo export --platform web --output-dir public (or pass dir as argv[2])
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', process.argv[2] || 'public');
const outDir = path.join(root, '_expo', 'static', 'js', 'web');
const replacement =
  '({env:{MODE:(typeof process!=="undefined"&&process.env&&process.env.NODE_ENV)||"development"}})';

function walkJs(dir) {
  if (!fs.existsSync(dir)) {
    console.warn('[fix-web-import-meta] Skip: directory not found:', dir);
    return;
  }
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walkJs(p);
    else if (name.endsWith('.js')) patchFile(p);
  }
}

function patchFile(filePath) {
  let s = fs.readFileSync(filePath, 'utf8');
  if (!s.includes('import.meta')) return;
  const next = s.split('import.meta').join(replacement);
  fs.writeFileSync(filePath, next, 'utf8');
  console.log('[fix-web-import-meta] Patched:', path.relative(path.join(__dirname, '..'), filePath));
}

walkJs(outDir);
console.log('[fix-web-import-meta] Done. Root:', root);
