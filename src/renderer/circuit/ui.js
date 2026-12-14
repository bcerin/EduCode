// Urejevalnik vezja (SVG) + simulacija programa. Enote: 1 enota = 0,1 palca (razmik lukenj).
(function () {
  const M = EduCircuit;
  const U = 14;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const WIRE_COLORS = ['#e5483f', '#222222', '#2f7dff', '#30b04a', '#f5b400', '#ff7a1a', '#9b59b6', '#ffffff'];
  const STOP = { stopped: true };

  function bandColors(ohms) {
    const cols = ['#111', '#8b4513', '#e02020', '#ff8c00', '#f0e000', '#10a010', '#1040ff', '#8020d0', '#888', '#fff'];
    let exp = Math.floor(Math.log10(ohms)) - 1;
    if (exp < 0) exp = 0;
    const d = Math.round(ohms / Math.pow(10, exp));
    return [cols[Math.floor(d / 10) % 10], cols[d % 10], cols[Math.min(9, exp)], '#d4af37'];
  }

  function init(opts) {
    const svg = opts.svg;
    const $ = (id) => document.getElementById(id);
    let circuit = M.defaultCircuit();
    let selected = null; // {kind:'comp'|'wire', id}
    let view = { x: 30, y: 12, k: 1.45 };
    let wireColor = WIRE_COLORS[0];
    let drag = null;
    const sim = { running: false, pins: {}, modes: {}, burned: {}, pressed: {}, result: null, token: null };

    svg.innerHTML = `<defs><filter id="glow" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="0.9"/></filter></defs>
      <g id="vp"><g id="L-bb"></g><g id="L-comp"></g><g id="L-wire"></g><g id="L-pin"></g><g id="L-over"></g></g>`;
    const vp = svg.querySelector('#vp');
    const L = { bb: svg.querySelector('#L-bb'), comp: svg.querySelector('#L-comp'), wire: svg.querySelector('#L-wire'), pin: svg.querySelector('#L-pin'), over: svg.querySelector('#L-over') };

    const f2 = (n) => Math.round(n * 100) / 100;
    const compById = (id) => circuit.comps.find((c) => c.id === id);

    // ---------- risanje komponent ----------
    function drawBreadboard(c) {
      let s = `<g class="comp bb${isSel('comp', c.id) ? ' sel' : ''}" data-id="${c.id}" transform="translate(${c.x} ${c.y})">`;
      s += `<rect x="0" y="0" width="${M.BB.width}" height="${M.BB.height}" rx="0.8" fill="#f1efe6" stroke="#c9c5b5" stroke-width="0.12"/>`;
      s += `<rect x="0.6" y="10.4" width="${M.BB.width - 1.2}" height="1.2" fill="#dcd8c8"/>`;
      [[0, '#e5483f'], [1, '#2f7dff'], [2, '#e5483f'], [3, '#2f7dff']].forEach(([r, col]) => {
        const y = M.BB.railY[r];
        s += `<line x1="3" x2="33" y1="${y - 0.65}" y2="${y - 0.65}" stroke="${col}" stroke-width="0.08" opacity=".7"/>`;
        s += `<text x="1.4" y="${y + 0.25}" font-size="0.9" fill="${col}" text-anchor="middle" pointer-events="none">${r % 2 === 0 ? '+' : '−'}</text>`;
      });
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].forEach((row) => {
        s += `<text x="1.1" y="${M.BB.rowY[row] + 0.3}" font-size="0.75" fill="#999" text-anchor="middle" pointer-events="none">${row}</text>`;
      });
      for (let col = 0; col < M.BB.cols; col++) {
        if (col === 0 || (col + 1) % 5 === 0) {
          s += `<text x="${M.BB.mainX + col}" y="4.2" font-size="0.7" fill="#999" text-anchor="middle" pointer-events="none">${col + 1}</text>`;
          s += `<text x="${M.BB.mainX + col}" y="18" font-size="0.7" fill="#999" text-anchor="middle" pointer-events="none">${col + 1}</text>`;
        }
      }
      s += '</g>';
      const holes = M.bbHoles(c).map((h) =>
        `<rect class="hole" data-c="${c.id}" data-h="${h.id}" x="${f2(h.x - 0.32)}" y="${f2(h.y - 0.32)}" width="0.64" height="0.64" rx="0.12"/>`).join('');
      return s + `<g class="holes">${holes}</g>`;
    }

    function drawNano(c) {
      const pins = M.localPins('nano');
      const dHigh = sim.running && sim.pins.D13 === 1 && sim.result;
      let s = `<rect x="-3.7" y="1.7" width="2.4" height="2.6" fill="#c3c7cc" stroke="#8a8f96" stroke-width="0.1"/>`;
      s += `<rect x="-1.5" y="-0.75" width="17.5" height="7.5" rx="0.35" fill="#00878f" stroke="#006970" stroke-width="0.12"/>`;
      s += `<rect x="4" y="2" width="4" height="2" fill="#1d1d1d"/><circle cx="1" cy="3" r="0.55" fill="#ddd" stroke="#888" stroke-width="0.08"/>`;
      s += `<circle cx="11.2" cy="3" r="0.28" fill="${dHigh ? '#ffd60a' : '#7a7a3a'}"/>`;
      if (dHigh) s += `<circle cx="11.2" cy="3" r="1.1" fill="#ffd60a" opacity=".5" filter="url(#glow)"/>`;
      s += `<circle cx="9" cy="3" r="0.28" fill="${sim.running ? '#3cff7a' : '#2a6a3a'}"/>`;
      s += `<text x="12.3" y="3.25" font-size="0.6" fill="#fff" pointer-events="none">L</text>`;
      s += `<text x="9.7" y="3.25" font-size="0.6" fill="#fff" pointer-events="none">ON</text>`;
      s += `<text x="5" y="3.15" font-size="0.6" fill="#888" pointer-events="none">NANO</text>`;
      pins.forEach((p) => {
        const top = p.y === 0;
        s += `<text transform="translate(${p.x + 0.2} ${top ? 0.55 : 5.45}) rotate(${top ? 90 : -90})" font-size="0.62" fill="#fff" pointer-events="none">${p.label}</text>`;
      });
      return s;
    }

    function drawLed(c) {
      const col = M.LED_COLORS[c.props.color] || M.LED_COLORS.red;
      const st = sim.running && sim.result && sim.result.leds[c.id];
      const burned = st && st.burned;
      const b = st && st.on ? Math.min(1, st.i / 0.015) : 0;
      let s = `<line x1="0" y1="0" x2="0" y2="-1.3" stroke="#9aa0a6" stroke-width="0.14"/><line x1="1" y1="0" x2="1" y2="-1.3" stroke="#9aa0a6" stroke-width="0.14"/>`;
      if (b > 0) s += `<circle cx="0.5" cy="-2.4" r="${f2(1.4 + 1.6 * b)}" fill="${col.css}" opacity="${f2(0.25 + 0.55 * b)}" filter="url(#glow)"/>`;
      s += `<path d="M-0.35,-1.2 L-0.35,-2.4 A0.85,0.85 0 0 1 1.35,-2.4 L1.35,-1.2 Z" fill="${burned ? '#555' : col.css}" opacity="${burned ? 1 : (st && st.on ? 1 : 0.55)}" stroke="#000" stroke-opacity=".35" stroke-width="0.08"/>`;
      s += `<rect x="-0.55" y="-1.3" width="2.1" height="0.25" fill="${burned ? '#444' : col.css}" opacity=".8"/>`;
      if (burned) s += `<path d="M-0.1,-2.7 L1.1,-1.5 M1.1,-2.7 L-0.1,-1.5" stroke="#111" stroke-width="0.18"/>`;
      if (st && st.on) s += `<text transform="rotate(${-90 * (c.r || 0)} 0.5 -3.8)" x="0.5" y="-3.8" font-size="0.65" fill="#222" text-anchor="middle" pointer-events="none">${Math.round(st.i * 1000)} mA</text>`;
      return s;
    }

    function drawResistor(c) {
      const bands = bandColors(c.props.ohms);
      let s = `<line x1="0" y1="0" x2="4" y2="0" stroke="#9aa0a6" stroke-width="0.14"/>`;
      s += `<rect x="0.9" y="-0.5" width="2.2" height="1" rx="0.3" fill="#d9c28a" stroke="#8a7a4a" stroke-width="0.06"/>`;
      [1.25, 1.65, 2.05, 2.7].forEach((x, i) => { s += `<rect x="${x}" y="-0.5" width="0.2" height="1" fill="${bands[i]}"/>`; });
      const v = c.props.ohms >= 1000 ? (c.props.ohms / 1000) + 'kΩ' : c.props.ohms + 'Ω';
      s += `<text transform="rotate(${-90 * (c.r || 0)} 2 -0.9)" x="2" y="-0.9" font-size="0.7" fill="#333" text-anchor="middle" pointer-events="none">${v}</text>`;
      return s;
    }

    function drawButton(c) {
      const down = !!sim.pressed[c.id];
      let s = `<rect x="-0.6" y="-0.6" width="3.2" height="4.2" rx="0.3" fill="#2d2d2d" stroke="#000" stroke-width="0.08"/>`;
      s += `<circle cx="1" cy="1.5" r="${down ? 0.85 : 1}" fill="${down ? '#1f4fa8' : '#2e6bd9'}" stroke="#102a5a" stroke-width="0.1"/>`;
      return s;
    }

    function drawSwitch(c) {
      const on = !!c.props.closed;
      let s = `<rect x="-0.6" y="-1.2" width="4.2" height="1.8" rx="0.3" fill="#4a4f57" stroke="#222" stroke-width="0.08"/>`;
      s += `<rect x="${on ? 1.9 : 0.1}" y="-1" width="1.4" height="1.2" rx="0.2" fill="${on ? '#30b04a' : '#c8cdd4'}"/>`;
      s += `<text transform="rotate(${-90 * (c.r || 0)} 1.5 -1.8)" x="1.5" y="-1.8" font-size="0.65" fill="#333" text-anchor="middle" pointer-events="none">${on ? 'ON' : 'OFF'}</text>`;
      return s;
    }

    function drawBattery(c) {
      const nine = c.type === 'battery9';
      const h = nine ? 6.4 : 3.6;
      let s = `<line x1="0" y1="0" x2="0" y2="-0.6" stroke="#e5483f" stroke-width="0.18"/><line x1="2" y1="0" x2="2" y2="-0.6" stroke="#222" stroke-width="0.18"/>`;
      s += `<rect x="-1.2" y="${-0.6 - h}" width="4.4" height="${h}" rx="0.4" fill="${nine ? '#222' : '#8a6d3b'}" stroke="#000" stroke-width="0.08"/>`;
      s += `<rect x="-1.2" y="${-0.6 - h}" width="4.4" height="1.2" rx="0.4" fill="${nine ? '#f5b400' : '#cfa44f'}"/>`;
      s += `<text transform="rotate(${-90 * (c.r || 0)} 1 ${-0.6 - h / 2 + 0.3})" x="1" y="${-0.6 - h / 2 + 0.3}" font-size="0.85" font-weight="bold" fill="#fff" text-anchor="middle" pointer-events="none">${nine ? '9 V' : '2×AA 3 V'}</text>`;
      s += `<text x="0" y="0.9" font-size="0.7" fill="#e5483f" text-anchor="middle" pointer-events="none">+</text><text x="2" y="0.9" font-size="0.7" fill="#333" text-anchor="middle" pointer-events="none">−</text>`;
      return s;
    }

    const DRAW = { nano: drawNano, led: drawLed, resistor: drawResistor, button: drawButton, switch: drawSwitch, battery9: drawBattery, battery3: drawBattery };
    const isSel = (kind, id) => selected && selected.kind === kind && selected.id === id;

    function wirePath(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const sag = Math.min(5, Math.hypot(dx, dy) * 0.3);
      return `M${a.x} ${a.y} C${a.x} ${a.y - sag} ${b.x} ${b.y - sag} ${b.x} ${b.y}`;
    }

    function render() {
      vp.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k * U})`);
      L.bb.innerHTML = circuit.comps.filter((c) => c.type === 'breadboard').map(drawBreadboard).join('');
      L.comp.innerHTML = circuit.comps.filter((c) => c.type !== 'breadboard').map((c) =>
        `<g class="comp${isSel('comp', c.id) ? ' sel' : ''}" data-id="${c.id}" data-type="${c.type}" transform="translate(${c.x} ${c.y}) rotate(${(c.r || 0) * 90})">${DRAW[c.type](c)}</g>`).join('');
      L.wire.innerHTML = circuit.wires.map((w) => {
        const a = M.resolveRef(circuit, w.a), b = M.resolveRef(circuit, w.b);
        if (!a || !b) return '';
        const d = wirePath(a, b);
        const sel = isSel('wire', w.id);
        return `<g class="wire">${sel ? `<path d="${d}" fill="none" stroke="#1e90ff" stroke-width="0.8" opacity=".5" stroke-linecap="round"/>` : ''}` +
          `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="0.42" stroke-linecap="round"/>` +
          `<path d="${d}" fill="none" stroke="${w.color}" stroke-width="0.3" stroke-linecap="round"/>` +
          `<circle cx="${a.x}" cy="${a.y}" r="0.28" fill="${w.color}" stroke="#000" stroke-opacity=".4" stroke-width="0.06"/><circle cx="${b.x}" cy="${b.y}" r="0.28" fill="${w.color}" stroke="#000" stroke-opacity=".4" stroke-width="0.06"/>` +
          `<path class="wire-hit" data-id="${w.id}" d="${d}" fill="none" stroke="transparent" stroke-width="0.9"/></g>`;
      }).join('');
      L.pin.innerHTML = circuit.comps.filter((c) => c.type !== 'breadboard').map((c) =>
        M.compPins(c).map((p) => `<circle class="pin" data-c="${c.id}" data-p="${p.id}" cx="${p.x}" cy="${p.y}" r="0.45"/>`).join('')).join('');
      L.over.innerHTML = drag && drag.kind === 'wire' && drag.cur
        ? `<path d="${wirePath(drag.from, drag.cur)}" fill="none" stroke="${wireColor}" stroke-width="0.3" stroke-dasharray="0.5 0.4" stroke-linecap="round"/>` : '';
      svg.classList.toggle('running', sim.running);
      renderProps();
    }

    // ---------- lastnosti / orodja ----------
    function renderProps() {
      const box = $('props');
      if (!box) return;
      const c = selected && selected.kind === 'comp' ? compById(selected.id) : null;
      let h = '';
      if (sim.running) h = '<span class="hint">Simulacija teče – klikni stikalo ali tipko.</span>';
      else if (c) {
        if (c.type === 'led') h += `Barva: <select data-prop="color">${Object.entries(M.LED_COLORS).map(([k, v]) => `<option value="${k}"${c.props.color === k ? ' selected' : ''}>${v.name}</option>`).join('')}</select>`;
        if (c.type === 'resistor') h += `Upornost: <select data-prop="ohms">${M.RESISTOR_VALUES.map((v) => `<option value="${v}"${c.props.ohms === v ? ' selected' : ''}>${v >= 1000 ? v / 1000 + ' kΩ' : v + ' Ω'}</option>`).join('')}</select>`;
        if (c.type === 'switch') h += `<label><input type="checkbox" data-prop="closed"${c.props.closed ? ' checked' : ''}> vklopljeno</label>`;
        if (c.type !== 'breadboard') h += ` <button data-act="rotate">↻ Zasukaj (R)</button>`;
        h += ` <button data-act="delete">🗑 Izbriši</button>`;
      } else if (selected && selected.kind === 'wire') {
        h += 'Barva žice: ' + WIRE_COLORS.map((col) => `<span class="sw" data-wcolor="${col}" style="background:${col}"></span>`).join('') + ` <button data-act="delete">🗑 Izbriši</button>`;
      } else {
        h = 'Nova žica: povleci od luknje/nožice do druge. Barva: ' + WIRE_COLORS.map((col) => `<span class="sw${col === wireColor ? ' on' : ''}" data-wcolor="${col}" style="background:${col}"></span>`).join('');
      }
      box.innerHTML = h;
    }

    $('props').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      const sw = e.target.closest('[data-wcolor]');
      if (sw) {
        const col = sw.dataset.wcolor;
        if (selected && selected.kind === 'wire') { circuit.wires.find((w) => w.id === selected.id).color = col; } else wireColor = col;
        render();
      }
      if (act && act.dataset.act === 'rotate') rotateSel();
      if (act && act.dataset.act === 'delete') deleteSel();
    });
    $('props').addEventListener('change', (e) => {
      const key = e.target.dataset.prop;
      const c = selected && compById(selected.id);
      if (!key || !c) return;
      if (key === 'closed') c.props.closed = e.target.checked;
      else if (key === 'ohms') c.props.ohms = Number(e.target.value);
      else c.props[key] = e.target.value;
      render();
    });

    function rotateSel() {
      const c = selected && selected.kind === 'comp' && compById(selected.id);
      if (c && c.type !== 'breadboard' && !sim.running) { c.r = ((c.r || 0) + 1) % 4; render(); }
    }
    function deleteSel() {
      if (!selected || sim.running) return;
      if (selected.kind === 'wire') circuit.wires = circuit.wires.filter((w) => w.id !== selected.id);
      else {
        circuit.comps = circuit.comps.filter((c) => c.id !== selected.id);
        circuit.wires = circuit.wires.filter((w) => w.a.c !== selected.id && w.b.c !== selected.id);
      }
      selected = null;
      render();
    }

    // ---------- paleta ----------
    const PALETTE = [
      { type: 'nano', label: 'Arduino Nano', color: '#00878f' },
      { type: 'breadboard', label: 'Breadboard', color: '#d9d5c4' },
      { type: 'led', props: { color: 'red' }, label: 'LED', color: '#ff3b30' },
      { type: 'led', props: { color: 'green' }, label: 'LED', color: '#30d158' },
      { type: 'led', props: { color: 'yellow' }, label: 'LED', color: '#ffd60a' },
      { type: 'led', props: { color: 'blue' }, label: 'LED', color: '#2f7dff' },
      { type: 'resistor', label: 'Upor', color: '#d9c28a' },
      { type: 'button', label: 'Tipka', color: '#2e6bd9' },
      { type: 'switch', label: 'Stikalo', color: '#8b9099' },
      { type: 'battery9', label: 'Baterija 9 V', color: '#f5b400' },
      { type: 'battery3', label: 'Baterija 3 V', color: '#b98a3c' }
    ];
    const pal = $('palette');
    pal.innerHTML = PALETTE.map((p, i) => `<div class="pal" draggable="true" data-i="${i}" title="Povleci na vezje ali klikni"><i style="background:${p.color}"></i>${p.label}</div>`).join('');

    function addFromPalette(i, x, y) {
      if (sim.running) return;
      const p = PALETTE[i];
      if (p.type === 'nano' && circuit.comps.some((c) => c.type === 'nano')) { opts.log('V vezju je lahko samo en Arduino Nano.'); return; }
      const c = M.addComp(circuit, p.type, Math.round(x), Math.round(y), p.props ? Object.assign({}, p.props) : null);
      selected = { kind: 'comp', id: c.id };
      render();
    }
    pal.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', e.target.closest('.pal').dataset.i); });
    pal.addEventListener('click', (e) => {
      const p = e.target.closest('.pal');
      if (!p) return;
      const r = svg.getBoundingClientRect();
      const u = toUnits({ clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.75 });
      addFromPalette(Number(p.dataset.i), u.x - 2, u.y);
    });
    svg.addEventListener('dragover', (e) => e.preventDefault());
    svg.addEventListener('drop', (e) => {
      e.preventDefault();
      const i = Number(e.dataTransfer.getData('text/plain'));
      if (!isNaN(i) && PALETTE[i]) { const u = toUnits(e); addFromPalette(i, u.x, u.y); }
    });

    // ---------- miška ----------
    function toUnits(ev) {
      const r = svg.getBoundingClientRect();
      return { x: (ev.clientX - r.left - view.x) / (view.k * U), y: (ev.clientY - r.top - view.y) / (view.k * U) };
    }
    function refPos(el) {
      const c = el.dataset.c;
      const ref = el.dataset.h !== undefined ? { c, h: el.dataset.h } : { c, p: el.dataset.p };
      const pos = M.resolveRef(circuit, ref);
      return pos ? { ref, x: pos.x, y: pos.y } : null;
    }

    svg.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      const t = e.target;
      if (sim.running) {
        const comp = t.closest('.comp');
        const c = comp && compById(comp.dataset.id);
        if (c && c.type === 'switch') { c.props.closed = !c.props.closed; update(); }
        else if (c && c.type === 'button') {
          sim.pressed[c.id] = true; update();
          const up = () => { delete sim.pressed[c.id]; window.removeEventListener('pointerup', up); update(); };
          window.addEventListener('pointerup', up);
        }
        return;
      }
      const pinEl = t.closest('.pin, .hole');
      if (pinEl) {
        const from = refPos(pinEl);
        if (from) { drag = { kind: 'wire', from, cur: { x: from.x, y: from.y } }; selected = null; render(); }
        e.preventDefault();
        return;
      }
      const comp = t.closest('.comp');
      if (comp) {
        const c = compById(comp.dataset.id);
        selected = { kind: 'comp', id: c.id };
        const u = toUnits(e);
        drag = { kind: 'comp', c, sx: u.x, sy: u.y, ox: c.x, oy: c.y };
        render();
        e.preventDefault();
        return;
      }
      const wire = t.closest('.wire-hit');
      if (wire) { selected = { kind: 'wire', id: wire.dataset.id }; render(); return; }
      selected = null;
      drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
      render();
    });

    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (drag.kind === 'pan') { view.x = drag.ox + e.clientX - drag.sx; view.y = drag.oy + e.clientY - drag.sy; render(); return; }
      const u = toUnits(e);
      if (drag.kind === 'comp') {
        drag.c.x = drag.ox + Math.round(u.x - drag.sx);
        drag.c.y = drag.oy + Math.round(u.y - drag.sy);
        render();
      } else if (drag.kind === 'wire') {
        const el = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList && (x.classList.contains('pin') || x.classList.contains('hole')));
        const p = el && refPos(el);
        drag.cur = p ? { x: p.x, y: p.y } : u;
        render();
      }
    });
    window.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.kind === 'wire') {
        const el = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.classList && (x.classList.contains('pin') || x.classList.contains('hole')));
        const to = el && refPos(el);
        if (to && JSON.stringify(to.ref) !== JSON.stringify(d.from.ref)) {
          const w = { id: M.newId('w'), a: d.from.ref, b: to.ref, color: wireColor };
          circuit.wires.push(w);
          selected = { kind: 'wire', id: w.id };
        }
      }
      render();
    });
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      const nk = Math.min(3, Math.max(0.4, view.k * (e.deltaY < 0 ? 1.1 : 0.9)));
      view.x = mx - (mx - view.x) * (nk / view.k);
      view.y = my - (my - view.y) * (nk / view.k);
      view.k = nk;
      render();
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test((e.target.tagName || '')) || e.target.closest && e.target.closest('#blockly')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') deleteSel();
      else if (e.key === 'r' || e.key === 'R') rotateSel();
      else if (e.key === 'Escape') { selected = null; render(); }
    });

    // ---------- simulacija ----------
    function update() {
      sim.result = M.solve(circuit, { pins: sim.pins, modes: sim.modes, burned: sim.burned, pressed: sim.pressed });
      for (const id in sim.result.leds) if (sim.result.leds[id].burned) sim.burned[id] = true;
      const st = $('circuit-status');
      st.textContent = sim.result.warnings.join('  ');
      st.className = sim.result.warnings.length ? 'warn' : '';
      render();
    }
    function evalCond(c) {
      if (!c) return false;
      const r = M.solve(circuit, { pins: sim.pins, modes: sim.modes, burned: sim.burned, pressed: sim.pressed });
      const high = (r.pinVolt[c.pin] || 0) > 2.5;
      return high === !!c.level;
    }
    const sleep = (ms, tok) => new Promise((resolve, reject) => {
      const h = setTimeout(resolve, ms);
      tok.cancel = () => { clearTimeout(h); reject(STOP); };
    });
    async function exec(steps, tok) {
      for (const s of steps) {
        if (tok.stopped) throw STOP;
        if (s.op === 'write') { sim.pins[s.pin] = s.level; if (!sim.modes[s.pin]) sim.modes[s.pin] = 'out'; update(); }
        else if (s.op === 'mode') {
          sim.modes[s.pin] = s.mode === 'OUTPUT' ? 'out' : s.mode === 'INPUT_PULLUP' ? 'pullup' : 'in';
          if (s.mode === 'OUTPUT' && sim.pins[s.pin] === undefined) sim.pins[s.pin] = 0;
          update();
        } else if (s.op === 'if') {
          const branch = evalCond(s.cond) ? s.then : s.else;
          await exec(branch, tok);
        }
        else if (s.op === 'wait') await sleep(s.ms, tok);
        else if (s.op === 'repeat') {
          for (let i = 0; i < s.n; i++) { const t = performance.now(); await exec(s.body, tok); if (performance.now() - t < 2) await sleep(2, tok); }
        } else if (s.op === 'forever') {
          for (;;) { const t = performance.now(); await exec(s.body, tok); if (performance.now() - t < 2) await sleep(2, tok); }
        }
      }
    }

    function start() {
      stop(true);
      const prog = opts.getProgram();
      sim.running = true;
      sim.pins = {}; sim.modes = {}; sim.burned = {}; sim.pressed = {};
      prog.pins.forEach((p) => { sim.pins[p] = 0; sim.modes[p] = 'out'; });
      selected = null;
      const tok = { stopped: false, cancel: null };
      sim.token = tok;
      update();
      setRunUi(true);
      exec(prog.steps, tok).then(() => opts.log('✔ Program se je končal.'), (err) => { if (err !== STOP) opts.log('Napaka simulacije: ' + err); });
    }
    function stop(silent) {
      if (sim.token) { sim.token.stopped = true; if (sim.token.cancel) sim.token.cancel(); sim.token = null; }
      if (!sim.running) return;
      sim.running = false; sim.pins = {}; sim.modes = {}; sim.burned = {}; sim.pressed = {}; sim.result = null;
      $('circuit-status').textContent = ''; $('circuit-status').className = '';
      setRunUi(false);
      render();
    }
    function setRunUi(on) {
      const b = $('btn-sim');
      b.textContent = on ? '■ Ustavi simulacijo' : '▶ Zaženi simulacijo';
      b.classList.toggle('stop', on);
    }
    $('btn-sim').onclick = () => (sim.running ? stop() : start());

    render();
    return {
      getCircuit: () => JSON.parse(JSON.stringify(circuit)),
      setCircuit(c) { stop(true); circuit = c && c.comps ? c : M.defaultCircuit(); M.syncSeq(circuit); selected = null; render(); },
      reset() { stop(true); circuit = M.defaultCircuit(); selected = null; render(); },
      stop
    };
  }

  window.EduCircuitUI = { init };
})();
