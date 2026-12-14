const Blockly = require('blockly');
const define = require('../src/renderer/educode-blocks.js');
const { generateSketch, buildProgram } = define(Blockly);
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

const prog = buildProgram(ws);
assert.deepStrictEqual(prog.pins.sort(), ['D13', 'D2', 'D7']);
assert.strictEqual(prog.steps[0].op, 'forever');
assert.strictEqual(prog.steps[0].body[2].op, 'repeat');
assert.strictEqual(prog.steps[0].body[1].ms, 500);

// če + digital read + pin mode
const ws2 = new Blockly.Workspace();
const mk2 = (type, f = {}) => { const b = ws2.newBlock(type); for (const k in f) b.setFieldValue(f[k], k); return b; };
const st = mk2('educode_start'), pm = mk2('educode_pin_mode', { PIN: '2', MODE: 'INPUT_PULLUP' });
const fv = mk2('educode_forever'), ie = mk2('educode_if_else'), rd = mk2('educode_digital_read', { PIN: '2', LEVEL: 'LOW' });
const wOn = mk2('educode_digital_write', { PIN: '13', LEVEL: 'HIGH' }), wOff = mk2('educode_digital_write', { PIN: '13', LEVEL: 'LOW' });
ie.getInput('COND').connection.connect(rd.outputConnection);
ie.getInput('DO').connection.connect(wOn.previousConnection);
ie.getInput('ELSE').connection.connect(wOff.previousConnection);
fv.getInput('DO').connection.connect(ie.previousConnection);
chain(st, pm, fv);
const g2 = generateSketch(ws2).code;
console.log(g2);
assert(g2.includes('pinMode(2, INPUT_PULLUP);') && g2.includes('pinMode(13, OUTPUT);') && !g2.includes('pinMode(2, OUTPUT)'));
assert(g2.includes('if (digitalRead(2) == LOW) {') && g2.includes('} else {'));
const p2 = buildProgram(ws2);
assert.strictEqual(p2.steps[0].op, 'mode');
assert.deepStrictEqual(p2.steps[1].body[0].cond, { pin: 'D2', level: 0 });
assert.strictEqual(p2.steps[1].body[0].else.length, 1);

const empty = new Blockly.Workspace();
assert(generateSketch(empty).warnings.length === 1);
console.log('OK');
