const Blockly = require('blockly');
const define = require('../src/renderer/educode-blocks.js');
const { generateSketch } = define(Blockly);
const assert = require('assert');

const ws = new Blockly.Workspace();
function mk(type, f = {}) { const b = ws.newBlock(type); for (const k in f) b.setFieldValue(f[k], k); return b; }
function chain(...bs) { for (let i = 0; i < bs.length - 1; i++) bs[i].nextConnection.connect(bs[i + 1].previousConnection); }

const start = mk('educode_start');
const forever = mk('educode_forever');
const on = mk('educode_digital_write', { PIN: '13', LEVEL: 'HIGH' });
const w1 = mk('educode_wait', { SECONDS: '0.5' });
const rep = mk('educode_repeat', { TIMES: '3' });
const off = mk('educode_digital_write', { PIN: '7', LEVEL: 'LOW' });
const w2 = mk('educode_wait', { SECONDS: '2' });
const rep2 = mk('educode_repeat', { TIMES: '2' });
const on2 = mk('educode_digital_write', { PIN: '2', LEVEL: 'HIGH' });
rep2.getInput('DO').connection.connect(on2.previousConnection);
chain(on, w1, rep);
rep.getInput('DO').connection.connect(off.previousConnection);
chain(off, w2, rep2);
forever.getInput('DO').connection.connect(on.previousConnection);
chain(start, forever);

const { code, warnings } = generateSketch(ws);
console.log(code);
assert.deepStrictEqual(warnings, []);
assert(code.includes('pinMode(2, OUTPUT);') && code.includes('pinMode(7, OUTPUT);') && code.includes('pinMode(13, OUTPUT);'));
assert(code.includes('while (true) {'));
assert(code.includes('delay(500);') && code.includes('delay(2000);'));
assert(code.includes('for (unsigned int i0 = 0; i0 < 3; i0++)'));
assert(code.includes('digitalWrite(13, HIGH);'));

const empty = new Blockly.Workspace();
assert(generateSketch(empty).warnings.length === 1);
console.log('OK');
