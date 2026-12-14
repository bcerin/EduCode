// Definicije blokov EduCode in generator Arduino kode.
// Deluje v brskalniku (global Blockly) in v Node (za teste).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.defineEduCode = factory;
})(typeof self !== 'undefined' ? self : this, function defineEduCode(Blockly) {
  // Barve kategorij v slogu Scratch 3 (primarna / sekundarna / obroba)
  const STYLES = {
    scratch_events:  { colourPrimary: '#FFBF00', colourSecondary: '#E6AC00', colourTertiary: '#CC9900', hat: 'cap' },
    scratch_control: { colourPrimary: '#FFAB19', colourSecondary: '#EC9C13', colourTertiary: '#CF8B17' },
    scratch_motion:  { colourPrimary: '#4C97FF', colourSecondary: '#4280D7', colourTertiary: '#3373CC' }
  };
  function applyStyle(block, name) {
    const t = block.workspace && block.workspace.getTheme && block.workspace.getTheme();
    if (t && t.blockStyles && t.blockStyles[name]) block.setStyle(name);
    else block.setColour(STYLES[name].colourPrimary);
  }

  const PINS = [];
  for (let i = 2; i <= 13; i++) PINS.push(['D' + i, String(i)]);

  Blockly.Blocks['educode_start'] = {
    init() {
      this.appendDummyInput().appendField('ko se program zažene');
      this.setNextStatement(true);
      applyStyle(this, 'scratch_events');
      this.setTooltip('Tu se program začne. Pritrdi ukaze pod ta blok.');
    }
  };

  Blockly.Blocks['educode_forever'] = {
    init() {
      this.appendDummyInput().appendField('ponavljaj za vedno');
      this.appendStatementInput('DO');
      this.setPreviousStatement(true);
      applyStyle(this, 'scratch_control');
      this.setTooltip('Ukaze znotraj bloka ponavlja brez konca.');
    }
  };

  Blockly.Blocks['educode_repeat'] = {
    init() {
      this.appendDummyInput()
        .appendField('ponovi')
        .appendField(new Blockly.FieldNumber(10, 1, 65535, 1), 'TIMES')
        .appendField('krat');
      this.appendStatementInput('DO');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      applyStyle(this, 'scratch_control');
      this.setTooltip('Ukaze znotraj bloka ponovi izbrano število krat.');
    }
  };

  Blockly.Blocks['educode_wait'] = {
    init() {
      this.appendDummyInput()
        .appendField('čakaj')
        .appendField(new Blockly.FieldNumber(1, 0, 3600, 0.001), 'SECONDS')
        .appendField('sekund');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      applyStyle(this, 'scratch_control');
      this.setTooltip('Počaka izbrano število sekund (npr. 0.5 = pol sekunde).');
    }
  };

  Blockly.Blocks['educode_digital_write'] = {
    init() {
      this.appendDummyInput()
        .appendField('digital write pin')
        .appendField(new Blockly.FieldDropdown(PINS), 'PIN')
        .appendField('na')
        .appendField(new Blockly.FieldDropdown([['VISOKO (HIGH)', 'HIGH'], ['NIZKO (LOW)', 'LOW']]), 'LEVEL');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      applyStyle(this, 'scratch_motion');
      this.setTooltip('Vklopi (HIGH) ali izklopi (LOW) digitalni izhod.');
    }
  };

  // ---- Generator ----
  const gen = new Blockly.Generator('Arduino');
  gen.INDENT = '  ';
  gen.scrub_ = function (block, code) {
    const next = block.nextConnection && block.nextConnection.targetBlock();
    return code + (next ? gen.blockToCode(next) : '');
  };

  function indent(text, n) {
    const pad = gen.INDENT.repeat(n);
    return text.split('\n').map((l) => (l ? pad + l : l)).join('\n');
  }
  function depthOfRepeat(block) {
    let d = 0;
    for (let p = block.getSurroundParent(); p; p = p.getSurroundParent()) {
      if (p.type === 'educode_repeat') d++;
    }
    return d;
  }

  gen.forBlock = gen.forBlock || {};
  gen.forBlock['educode_start'] = () => '';
  gen.forBlock['educode_wait'] = (b) => {
    const s = Number(b.getFieldValue('SECONDS'));
    const ms = Math.round((isFinite(s) ? s : 0) * 1000);
    return `delay(${ms});\n`;
  };
  gen.forBlock['educode_digital_write'] = (b) =>
    `digitalWrite(${Number(b.getFieldValue('PIN'))}, ${b.getFieldValue('LEVEL')});\n`;
  gen.forBlock['educode_forever'] = (b) => {
    const body = gen.statementToCode(b, 'DO');
    return `while (true) {\n${body}}\n`;
  };
  gen.forBlock['educode_repeat'] = (b) => {
    const v = 'i' + depthOfRepeat(b);
    const n = Math.max(1, Math.floor(Number(b.getFieldValue('TIMES')) || 1));
    const body = gen.statementToCode(b, 'DO');
    return `for (unsigned int ${v} = 0; ${v} < ${n}; ${v}++) {\n${body}}\n`;
  };
  function collectPins(block, pins) {
    for (let b = block; b; b = b.getNextBlock()) {
      if (b.type === 'educode_digital_write') pins.add(Number(b.getFieldValue('PIN')));
      for (const input of b.inputList) {
        if (input.type === Blockly.NEXT_STATEMENT && input.connection && input.connection.targetBlock()) {
          collectPins(input.connection.targetBlock(), pins);
        }
      }
    }
  }

  // Vrne {code, warnings}. Izvede se samo veriga pod blokom "ko se program zažene".
  function generateSketch(workspace) {
    const warnings = [];
    const starts = workspace.getTopBlocks(true).filter((b) => b.type === 'educode_start');
    if (starts.length === 0) {
      warnings.push('Manjka blok »ko se program zažene«.');
    } else if (starts.length > 1) {
      warnings.push('Uporabljen bo samo prvi blok »ko se program zažene«.');
    }
    const loose = workspace.getTopBlocks(true).filter((b) => b.type !== 'educode_start');
    if (loose.length) warnings.push('Bloki, ki niso pritrjeni na »ko se program zažene«, se ne izvedejo.');

    const first = starts[0];
    const firstBlock = first ? first.getNextBlock() : null;
    const pins = new Set();
    if (firstBlock) collectPins(firstBlock, pins);
    const body = firstBlock ? indent(gen.blockToCode(firstBlock), 1) : '';
    const pinModes = [...pins].sort((a, b) => a - b).map((p) => `  pinMode(${p}, OUTPUT);\n`).join('');

    const code =
      '// Ustvarjeno z EduCode\n' +
      'void setup() {\n' + pinModes + body + '}\n\n' +
      'void loop() {\n  // prazno\n}\n';
    return { code, warnings };
  }

  // Program kot drevo korakov za simulator: {steps, pins}
  function chainToSteps(block, pins) {
    const steps = [];
    for (let b = block; b; b = b.getNextBlock()) {
      if (b.type === 'educode_digital_write') {
        const pin = 'D' + Number(b.getFieldValue('PIN'));
        pins.add(pin);
        steps.push({ op: 'write', pin, level: b.getFieldValue('LEVEL') === 'HIGH' ? 1 : 0 });
      } else if (b.type === 'educode_wait') {
        steps.push({ op: 'wait', ms: Math.round(Number(b.getFieldValue('SECONDS')) * 1000) || 0 });
      } else if (b.type === 'educode_repeat') {
        steps.push({ op: 'repeat', n: Math.max(1, Math.floor(Number(b.getFieldValue('TIMES')) || 1)),
          body: chainToSteps(b.getInputTargetBlock('DO'), pins) });
      } else if (b.type === 'educode_forever') {
        steps.push({ op: 'forever', body: chainToSteps(b.getInputTargetBlock('DO'), pins) });
      }
    }
    return steps;
  }
  function buildProgram(workspace) {
    const start = workspace.getTopBlocks(true).find((b) => b.type === 'educode_start');
    const pins = new Set();
    const steps = start ? chainToSteps(start.getNextBlock(), pins) : [];
    return { steps, pins: [...pins] };
  }

  return { generator: gen, generateSketch, buildProgram, STYLES };
});
