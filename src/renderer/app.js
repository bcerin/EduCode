(function () {
  const { generateSketch, buildProgram, STYLES } = defineEduCode(Blockly);
  const scratchTheme = Blockly.Theme.defineTheme('scratch', {
    name: 'scratch', base: Blockly.Themes.Classic, blockStyles: STYLES,
    fontStyle: { family: '"Helvetica Neue", Helvetica, Arial, sans-serif', weight: 'bold', size: 12 },
    componentStyles: { workspaceBackgroundColour: '#F9F9F9', toolboxBackgroundColour: '#FFFFFF', flyoutBackgroundColour: '#F9F9F9', flyoutOpacity: 1, scrollbarColour: '#CECDCE', insertionMarkerColour: '#000000', insertionMarkerOpacity: 0.2 }
  });
  const $ = (id) => document.getElementById(id);

  const toolbox = {
    kind: 'categoryToolbox',
    contents: [
      { kind: 'category', name: 'Začetek', colour: '#FFBF00', contents: [{ kind: 'block', type: 'educode_start' }] },
      { kind: 'category', name: 'Krmiljenje', colour: '#FFAB19', contents: [
        { kind: 'block', type: 'educode_forever' }, { kind: 'block', type: 'educode_repeat' },
        { kind: 'block', type: 'educode_if', inputs: { COND: { block: { type: 'educode_digital_read', fields: { PIN: '2', LEVEL: 'LOW' } } } } },
        { kind: 'block', type: 'educode_if_else', inputs: { COND: { block: { type: 'educode_digital_read', fields: { PIN: '2', LEVEL: 'LOW' } } } } }] },
      { kind: 'category', name: 'Čakanje', colour: '#FFAB19', contents: [{ kind: 'block', type: 'educode_wait' }] },
      { kind: 'category', name: 'Pini', colour: '#4C97FF', contents: [{ kind: 'block', type: 'educode_pin_mode' }, { kind: 'block', type: 'educode_digital_write' }] },
      { kind: 'category', name: 'Zaznavanje', colour: '#5CB1D6', contents: [{ kind: 'block', type: 'educode_digital_read' }] }
    ]
  };

  const workspace = Blockly.inject('blockly', {
    toolbox, renderer: 'zelos', theme: scratchTheme, media: '../../node_modules/blockly/media/', trashcan: true,
    zoom: { controls: true, wheel: true, startScale: 1.0 }, grid: { spacing: 25, length: 2, colour: '#e0e0e0', snap: true }
  });

  function defaultProgram() {
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{
      type: 'educode_start', x: 40, y: 40, next: { block: { type: 'educode_forever', inputs: { DO: { block: {
        type: 'educode_digital_write', fields: { PIN: '13', LEVEL: 'HIGH' }, next: { block: {
          type: 'educode_wait', fields: { SECONDS: 1 }, next: { block: {
            type: 'educode_digital_write', fields: { PIN: '13', LEVEL: 'LOW' }, next: { block: {
              type: 'educode_wait', fields: { SECONDS: 1 } } } } } } } } } } } }
    }] } }, workspace);
  }

  let lastCode = '';
  function refreshCode() {
    const r = generateSketch(workspace);
    lastCode = r.code;
    $('code').textContent = r.code + (r.warnings.length ? '\n// ⚠ ' + r.warnings.join('\n// ⚠ ') : '');
    return r;
  }
  workspace.addChangeListener((e) => { if (!e.isUiEvent) refreshCode(); });

  const logEl = $('log');
  function log(line, cls) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = line;
    logEl.appendChild(d);
    logEl.scrollTop = logEl.scrollHeight;
  }
  const api = window.educode || null;
  if (api) api.onLog((l) => log(l));

  const circuitUI = EduCircuitUI.init({ svg: $('circuit'), getProgram: () => buildProgram(workspace), log });

  // delilnik med bloki in vezjem
  (function () {
    const sp = $('splitter'), bl = $('blockly');
    let down = false;
    sp.addEventListener('pointerdown', (e) => { down = true; e.preventDefault(); });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const w = Math.min(window.innerWidth - 360, Math.max(280, e.clientX));
      bl.style.flex = '0 0 ' + w + 'px';
      Blockly.svgResize(workspace);
    });
    window.addEventListener('pointerup', () => { down = false; });
  })();

  async function refreshPorts() {
    const sel = $('port');
    const prev = sel.value;
    if (!api) return;
    const r = await api.listPorts();
    sel.innerHTML = '';
    if (!r.ok || r.ports.length === 0) {
      sel.innerHTML = '<option value="">— ni vrat —</option>';
      if (!r.ok) log('Seznam vrat: ' + r.error, 'err');
      return;
    }
    r.ports.forEach((p) => {
      const o = document.createElement('option');
      o.value = p.address; o.textContent = p.label;
      sel.appendChild(o);
    });
    if (r.ports.some((p) => p.address === prev)) sel.value = prev;
  }

  $('btn-refresh').onclick = refreshPorts;
  $('btn-new').onclick = () => { if (confirm('Začnem nov projekt? Neshranjene spremembe bodo izgubljene.')) { workspace.clear(); defaultProgram(); circuitUI.reset(); refreshCode(); } };
  $('btn-save').onclick = async () => {
    const r = await api.saveProject(JSON.stringify({ educode: 2, blocks: Blockly.serialization.workspaces.save(workspace), circuit: circuitUI.getCircuit() }));
    if (r.ok) log('Shranjeno: ' + r.path, 'ok');
  };
  $('btn-open').onclick = async () => {
    const r = await api.openProject();
    if (!r.ok) return;
    try {
      const data = JSON.parse(r.json);
      workspace.clear();
      Blockly.serialization.workspaces.load(data.educode ? data.blocks : data, workspace);
      circuitUI.setCircuit(data.educode ? data.circuit : null);
      refreshCode();
    }
    catch (e) { log('Datoteke ni mogoče odpreti: ' + e.message, 'err'); }
  };
  $('btn-driver').onclick = async () => {
    const r = await api.installDriver();
    if (!r.ok) log(r.error, 'err');
  };
  $('btn-upload').onclick = async () => {
    const btn = $('btn-upload');
    const port = $('port').value;
    const r = refreshCode();
    if (r.warnings.length) r.warnings.forEach((w) => log('⚠ ' + w));
    if (!workspace.getTopBlocks().some((b) => b.type === 'educode_start')) return log('Dodaj blok »ko se program zažene«.', 'err');
    if (!port) return log('Izberi vrata (priključi Arduino in pritisni ⟳).', 'err');
    btn.disabled = true;
    logEl.textContent = '';
    const res = await api.upload(lastCode, port);
    log(res.ok ? '✔ Uspešno naloženo na Arduino Nano.' : '✖ ' + res.error, res.ok ? 'ok' : 'err');
    btn.disabled = false;
  };

  window.__edu = { workspace, circuitUI };
  defaultProgram();
  refreshCode();
  refreshPorts();
  window.addEventListener('resize', () => Blockly.svgResize(workspace));
})();
