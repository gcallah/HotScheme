// Runs every example in examples.js through the compiled interpreter and
// checks its last line of output. Usage: node web/teavm/test-examples.js
const path = require('path');
const hs = require(path.join(__dirname, 'generated', 'hotscheme.js'));
const examples = require(path.join(__dirname, 'examples.js'));

hs.hotschemeMain([]);
let failures = 0;
for (const ex of examples) {
  const lines = globalThis.hotschemeEval(ex.code).replace(/\n$/, '').split('\n');
  const last = lines[lines.length - 1];
  const errors = lines.filter(l => /^HotScheme (internal )?error/.test(l));
  const ok = !errors.length &&
    (ex.expect instanceof RegExp ? ex.expect.test(last) : last === ex.expect);
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${ex.title}: ${last}` +
    (ok ? '' : `\n     expected ${ex.expect}\n     output:\n       ${lines.join('\n       ')}`));
}
console.log(`\n${examples.length - failures}/${examples.length} examples passed`);
process.exit(failures ? 1 : 0);
