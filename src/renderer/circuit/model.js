// Model vezja: komponente, geometrija (v enotah = 0,1 palca), povezave in reševanje (nodalna analiza).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EduCircuit = api;
})(typeof self !== 'undefined' ? self : this, function () {
  const NANO_TOP = [['VIN', 'VIN'], ['GND1', 'GND'], ['RST1', 'RST'], ['5V', '5V'], ['A7', 'A7'], ['A6', 'A6'], ['A5', 'A5'],
    ['A4', 'A4'], ['A3', 'A3'], ['A2', 'A2'], ['A1', 'A1'], ['A0', 'A0'], ['REF', 'REF'], ['3V3', '3V3'], ['D13', 'D13']];
  const NANO_BOT = [['TX1', 'TX1'], ['RX0', 'RX0'], ['RST2', 'RST'], ['GND2', 'GND']];
  for (let i = 2; i <= 12; i++) NANO_BOT.push(['D' + i, 'D' + i]);

  const LED_COLORS = {
    red: { name: 'rdeča', vf: 1.9, css: '#ff3b30' },
    yellow: { name: 'rumena', vf: 2.0, css: '#ffd60a' },
    green: { name: 'zelena', vf: 2.2, css: '#30d158' },
    blue: { name: 'modra', vf: 3.0, css: '#2f7dff' },
    white: { name: 'bela', vf: 3.1, css: '#f5f5f5' }
  };
  const RESISTOR_VALUES = [100, 220, 330, 470, 1000, 2200, 4700, 10000];

  const BB = { cols: 30, width: 34, height: 22, mainX: 2, rowsTop: ['a', 'b', 'c', 'd', 'e'], rowsBot: ['f', 'g', 'h', 'i', 'j'],
    rowY: { a: 5, b: 6, c: 7, d: 8, e: 9, f: 12, g: 13, h: 14, i: 15, j: 16 }, railY: [1, 2, 19, 20], railN: 25 };
  const railX = (i) => 4 + i + Math.floor(i / 5);

  function rot(dx, dy, r) {
    for (let i = 0; i < ((r % 4) + 4) % 4; i++) { const t = dx; dx = -dy; dy = t; }
    return [dx, dy];
  }

  // lokalne zasnove nožic
  function localPins(type) {
    switch (type) {
      case 'nano': return NANO_TOP.map(([id, label], k) => ({ id, label, x: k, y: 0 }))
        .concat(NANO_BOT.map(([id, label], k) => ({ id, label, x: k, y: 6 })));
      case 'led': return [{ id: 'A', label: '+', x: 0, y: 0 }, { id: 'K', label: '−', x: 1, y: 0 }];
      case 'resistor': return [{ id: 'A', x: 0, y: 0 }, { id: 'B', x: 4, y: 0 }];
      case 'button': return [{ id: 'P1', x: 0, y: 0 }, { id: 'P2', x: 2, y: 0 }, { id: 'P3', x: 0, y: 3 }, { id: 'P4', x: 2, y: 3 }];
      case 'switch': return [{ id: 'A', x: 0, y: 0 }, { id: 'B', x: 3, y: 0 }];
      case 'battery9': case 'battery3': return [{ id: 'P', label: '+', x: 0, y: 0 }, { id: 'N', label: '−', x: 2, y: 0 }];
      default: return [];
    }
  }

  function compPins(c) {
    return localPins(c.type).map((p) => {
      const [dx, dy] = rot(p.x, p.y, c.r || 0);
      return { id: p.id, label: p.label, x: c.x + dx, y: c.y + dy, node: c.id + ':' + p.id };
    });
  }

  function bbHoles(c) {
    const out = [];
    for (const row of BB.rowsTop.concat(BB.rowsBot)) {
      const grp = BB.rowsTop.includes(row) ? 'T' : 'B';
      for (let col = 0; col < BB.cols; col++) {
        out.push({ id: row + col, x: c.x + BB.mainX + col, y: c.y + BB.rowY[row], node: `${c.id}:${grp}${col}` });
      }
    }
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < BB.railN; i++) out.push({ id: `r${r}_${i}`, x: c.x + railX(i), y: c.y + BB.railY[r], node: `${c.id}:R${r}` });
    }
    return out;
  }

  // Absolutna lega in vozlišče "reference" žice: {c:compId, p:pinId} ali {c:bbId, h:holeId}
  function resolveRef(circuit, ref) {
    const c = circuit.comps.find((k) => k.id === ref.c);
    if (!c) return null;
    if (ref.h !== undefined) {
      const h = bbHoles(c).find((x) => x.id === ref.h);
      return h ? { x: h.x, y: h.y, node: h.node } : null;
    }
    const p = compPins(c).find((x) => x.id === ref.p);
    return p ? { x: p.x, y: p.y, node: p.node } : null;
  }

  function makeUF() {
    const parent = new Map();
    const find = (a) => {
      if (!parent.has(a)) parent.set(a, a);
      let r = a;
      while (parent.get(r) !== r) r = parent.get(r);
      while (parent.get(a) !== r) { const n = parent.get(a); parent.set(a, r); a = n; }
      return r;
    };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
    return { find, union };
  }

  function solveLinear(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      if (Math.abs(A[p][i]) < 1e-30) continue;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / A[i][i];
        if (f === 0) continue;
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
      x[i] = Math.abs(A[i][i]) < 1e-30 ? 0 : s / A[i][i];
    }
    return x;
  }

  /**
   * state: { pins: {D13: 0|1, ...} (pini v načinu OUTPUT), burned: {ledId: true}, pressed: {btnId: true} }
   * vrne { leds: {id: {i, on, burned}}, warnings: [], pinCurrent: {D13: A}, nets }
   */
  function solve(circuit, state) {
    state = state || {};
    const pins = state.pins || {};
    const modes = state.modes || {};
    const burned = state.burned || {};
    const pressed = state.pressed || {};
    const uf = makeUF();

    // 1) povezave po skupnih koordinatah (nožica v luknji, nožica na nožici)
    const byPos = new Map();
    const touch = (x, y, node) => {
      const k = x + ',' + y;
      if (byPos.has(k)) uf.union(byPos.get(k), node); else { byPos.set(k, node); uf.find(node); }
    };
    for (const c of circuit.comps) {
      if (c.type === 'breadboard') bbHoles(c).forEach((h) => touch(h.x, h.y, h.node));
      else compPins(c).forEach((p) => touch(p.x, p.y, p.node));
    }
    // 2) notranje povezave, žice, zaprta stikala
    const N = (c, p) => c.id + ':' + p;
    for (const c of circuit.comps) {
      if (c.type === 'nano') uf.union(N(c, 'GND1'), N(c, 'GND2'));
      if (c.type === 'button') {
        uf.union(N(c, 'P1'), N(c, 'P2')); uf.union(N(c, 'P3'), N(c, 'P4'));
        if (pressed[c.id]) uf.union(N(c, 'P1'), N(c, 'P3'));
      }
      if (c.type === 'switch' && c.props && c.props.closed) uf.union(N(c, 'A'), N(c, 'B'));
    }
    for (const w of circuit.wires) {
      const a = resolveRef(circuit, w.a), b = resolveRef(circuit, w.b);
      if (a && b) uf.union(a.node, b.node);
    }

    // 3) elementi
    const res = [], leds = [], srcs = [];
    let ground = null;
    const readPins = {};
    const nanos = circuit.comps.filter((c) => c.type === 'nano');
    if (nanos.length) ground = uf.find(N(nanos[0], 'GND1'));
    else {
      const bat = circuit.comps.find((c) => c.type === 'battery9' || c.type === 'battery3');
      if (bat) ground = uf.find(N(bat, 'N'));
    }
    for (const c of circuit.comps) {
      const f = (p) => uf.find(N(c, p));
      if (c.type === 'resistor') res.push({ a: f('A'), b: f('B'), r: Math.max(1, (c.props && c.props.ohms) || 220) });
      else if (c.type === 'led') {
        const col = LED_COLORS[(c.props && c.props.color) || 'red'] || LED_COLORS.red;
        leds.push({ id: c.id, a: f('A'), k: f('K'), vf: col.vf, rd: 10, on: false, burned: !!burned[c.id] });
      } else if (c.type === 'battery9') srcs.push({ id: c.id, kind: 'battery', a: f('P'), b: f('N'), v: 9, r: 1.5 });
      else if (c.type === 'battery3') srcs.push({ id: c.id, kind: 'battery', a: f('P'), b: f('N'), v: 3, r: 0.8 });
      else if (c.type === 'nano' && c === nanos[0]) {
        srcs.push({ id: c.id, kind: '5V', a: f('5V'), b: ground, v: 5, r: 1 });
        srcs.push({ id: c.id, kind: '3V3', a: f('3V3'), b: ground, v: 3.3, r: 5 });
        for (let k = 2; k <= 13; k++) {
          const pin = 'D' + k;
          const mode = modes[pin] || (pin in pins ? 'out' : null);
          if (mode === 'out') srcs.push({ id: c.id, kind: 'pin', pin, a: f(pin), b: ground, v: pins[pin] ? 5 : 0, r: 25 });
          else if (mode === 'pullup') srcs.push({ id: c.id, kind: 'pullup', pin, a: f(pin), b: ground, v: 5, r: 30000 });
          readPins[pin] = f(pin);
        }
      }
    }

    // 4) indeksi vozlišč
    const idx = new Map();
    const ix = (n) => {
      if (n === ground) return -1;
      if (!idx.has(n)) idx.set(n, idx.size);
      return idx.get(n);
    };
    [...res, ...leds, ...srcs].forEach((e) => { e.ia = ix(e.a); e.ib = ix(e.b !== undefined ? e.b : e.k); });
    leds.forEach((l) => { l.ib = ix(l.k); });
    for (const pin in readPins) readPins[pin] = ix(readPins[pin]);
    const n = idx.size;

    let volt = new Array(n).fill(0);
    const vOf = (i) => (i < 0 ? 0 : volt[i]);
    const build = () => {
      const G = Array.from({ length: n }, () => new Array(n).fill(0));
      const I = new Array(n).fill(0);
      const add = (i, j, g) => { if (i >= 0 && j >= 0) G[i][j] += g; };
      for (let i = 0; i < n; i++) G[i][i] += 1e-9;
      const two = (a, b, g) => { add(a, a, g); add(b, b, g); add(a, b, -g); add(b, a, -g); };
      for (const e of res) two(e.ia, e.ib, 1 / e.r);
      for (const e of srcs) {
        const g = 1 / e.r;
        two(e.ia, e.ib, g);
        if (e.ia >= 0) I[e.ia] += g * e.v;
        if (e.ib >= 0) I[e.ib] -= g * e.v;
      }
      for (const l of leds) {
        if (!l.on || l.burned) continue;
        const g = 1 / l.rd;
        two(l.ia, l.ib, g);
        if (l.ia >= 0) I[l.ia] += g * l.vf;
        if (l.ib >= 0) I[l.ib] -= g * l.vf;
      }
      return [G, I];
    };

    const warnings = [];
    for (let round = 0; round < 3; round++) {
      for (let it = 0; it < 60; it++) {
        const [G, I] = build();
        volt = solveLinear(G, I);
        let changed = false;
        for (const l of leds) {
          if (l.burned) continue;
          const vd = vOf(l.ia) - vOf(l.ib);
          if (!l.on && vd > l.vf + 1e-6) { l.on = true; changed = true; }
          else if (l.on && (vd - l.vf) / l.rd < 0) { l.on = false; changed = true; }
        }
        if (!changed) break;
      }
      // pregorele LED
      let newBurn = false;
      for (const l of leds) {
        const i = l.on && !l.burned ? (vOf(l.ia) - vOf(l.ib) - l.vf) / l.rd : 0;
        l.i = i;
        if (i > 0.04) { l.burned = true; l.on = false; l.i = 0; newBurn = true; }
      }
      if (!newBurn) break;
    }

    const ledOut = {};
    leds.forEach((l) => { ledOut[l.id] = { i: l.i || 0, on: l.on, burned: l.burned }; });
    const pinCurrent = {};
    const pinVolt = {};
    for (const pin in readPins) pinVolt[pin] = vOf(readPins[pin]);
    for (const s of srcs) {
      const cur = (s.v - (vOf(s.ia) - vOf(s.ib))) / s.r;
      s.i = cur;
      if (s.kind === 'pin') {
        pinCurrent[s.pin] = cur;
        if (Math.abs(cur) > 0.04) warnings.push(`Pin ${s.pin} je preobremenjen (${Math.round(Math.abs(cur) * 1000)} mA). Uporabi upor!`);
      } else if (s.kind === 'battery' && Math.abs(cur) > 1) warnings.push('Kratek stik baterije! Dodaj upor.');
      else if (s.kind === '5V' && Math.abs(cur) > 0.5) warnings.push('Kratek stik na pinu 5V!');
    }
    for (const l of leds) if (l.burned) warnings.push('LED je pregorela – dodaj upor zaporedno z LED!');
    return { leds: ledOut, warnings: [...new Set(warnings)], pinCurrent, pinVolt };
  }

  let seq = 1;
  const newId = (prefix) => prefix + (seq++);
  function syncSeq(circuit) {
    const all = circuit.comps.map((c) => c.id).concat(circuit.wires.map((w) => w.id));
    for (const id of all) { const m = /(\d+)$/.exec(id); if (m) seq = Math.max(seq, Number(m[1]) + 1); }
  }

  function addComp(circuit, type, x, y, props) {
    const defaults = { led: { color: 'red' }, resistor: { ohms: 220 }, switch: { closed: false } };
    const c = { id: newId(type === 'breadboard' ? 'bb' : 'c'), type, x, y, r: 0, props: Object.assign({}, defaults[type] || {}, props || {}) };
    circuit.comps.push(c);
    return c;
  }

  // Začetno vezje: Nano na breadboardu, upor + LED na D13, GND na rail.
  function defaultCircuit() {
    seq = 1;
    const circuit = { comps: [], wires: [] };
    const bb = addComp(circuit, 'breadboard', 1, 2);
    const nano = addComp(circuit, 'nano', bb.x + BB.mainX + 3, bb.y + BB.rowY.e);
    const r = addComp(circuit, 'resistor', bb.x + BB.mainX + 17, bb.y + BB.rowY.b, { ohms: 220 });
    const led = addComp(circuit, 'led', bb.x + BB.mainX + 21, bb.y + BB.rowY.d, { color: 'red' });
    const wire = (a, b, color) => circuit.wires.push({ id: newId('w'), a, b, color });
    wire({ c: bb.id, h: 'a4' }, { c: bb.id, h: 'r1_1' }, '#222222'); // GND nano -> rail −
    wire({ c: bb.id, h: 'a22' }, { c: bb.id, h: 'r1_17' }, '#222222'); // katoda LED -> rail −
    return circuit;
  }

  return { BB, LED_COLORS, RESISTOR_VALUES, localPins, compPins, bbHoles, railX, rot, resolveRef, solve, addComp, newId, syncSeq, defaultCircuit };
});
