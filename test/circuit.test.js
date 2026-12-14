const assert = require('assert');
const M = require('../src/renderer/circuit/model.js');

const near = (a, b, tol) => assert(Math.abs(a - b) <= tol, `${a} != ${b}`);
const c = M.defaultCircuit();
const led = c.comps.find((x) => x.type === 'led');
const res = c.comps.find((x) => x.type === 'resistor');
const bb = c.comps.find((x) => x.type === 'breadboard');

// D13 mora ležati v isti koloni kot začetek upora (stolpec 17), upor-LED v stolpcu 21
let r = M.solve(c, { pins: { D13: 1 } });
console.log('D13=HIGH:', r.leds[led.id]);
near(r.leds[led.id].i, (5 - 1.9) / (25 + 220 + 10), 0.0005);
assert(r.leds[led.id].on);
r = M.solve(c, { pins: { D13: 0 } });
assert(!r.leds[led.id].on && r.leds[led.id].i === 0);
r = M.solve(c, { pins: {} });
assert(!r.leds[led.id].on);

// LED brez upora gori
c.comps.splice(c.comps.indexOf(res), 1);
c.wires.push({ id: 'wx', a: { c: bb.id, h: 'a17' }, b: { c: bb.id, h: 'a21' }, color: '#f00' });
r = M.solve(c, { pins: { D13: 1 } });
console.log('brez upora:', r.leds[led.id], r.warnings);
assert(r.leds[led.id].burned);

// baterija 9V + 330 + LED, stikalo
const c2 = { comps: [], wires: [] };
const bb2 = M.addComp(c2, 'breadboard', 0, 0);
const bat = M.addComp(c2, 'battery9', 5, 0 + 0);
const R2 = M.addComp(c2, 'resistor', 2 + 5, 5);
const L2 = M.addComp(c2, 'led', 2 + 9, 5);
const sw = M.addComp(c2, 'switch', 0, 0);
// ročno povezano z žicami med nožicami
const w = (a, b) => c2.wires.push({ id: M.newId('w'), a, b, color: '#000' });
bat.x = 40; bat.y = 40; sw.x = 40; sw.y = 50; R2.x = 60; R2.y = 40; L2.x = 70; L2.y = 40;
R2.props.ohms = 330;
w({ c: bat.id, p: 'P' }, { c: sw.id, p: 'A' });
w({ c: sw.id, p: 'B' }, { c: R2.id, p: 'A' });
w({ c: R2.id, p: 'B' }, { c: L2.id, p: 'A' });
w({ c: L2.id, p: 'K' }, { c: bat.id, p: 'N' });
r = M.solve(c2, {});
assert(!r.leds[L2.id].on, 'stikalo odprto');
sw.props.closed = true;
r = M.solve(c2, {});
console.log('baterija:', r.leds[L2.id]);
near(r.leds[L2.id].i, (9 - 1.9) / (330 + 10 + 1.5), 0.0007);

// tipka na D2 z INPUT_PULLUP
const c3 = M.defaultCircuit();
const nano = c3.comps.find((x) => x.type === 'nano');
const btn = M.addComp(c3, 'button', 100, 100);
c3.wires.push({ id: 'w91', a: { c: nano.id, p: 'D2' }, b: { c: btn.id, p: 'P1' }, color: '#000' });
c3.wires.push({ id: 'w92', a: { c: nano.id, p: 'GND2' }, b: { c: btn.id, p: 'P3' }, color: '#000' });
r = M.solve(c3, { modes: { D2: 'pullup' }, pressed: {} });
assert(r.pinVolt.D2 > 4.9, 'nepritisnjena = HIGH: ' + r.pinVolt.D2);
r = M.solve(c3, { modes: { D2: 'pullup' }, pressed: { [btn.id]: true } });
assert(r.pinVolt.D2 < 0.1, 'pritisnjena = LOW');
r = M.solve(c3, { modes: { D2: 'in' }, pressed: {} });
assert(r.pinVolt.D2 < 0.1, 'plavajoč vhod = LOW v simulaciji');
console.log('OK');
