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
    scratch_sensing: { colourPrimary: '#5CB1D6', colourSecondary: '#47A8D1', colourTertiary: '#2E8EB8' },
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

  const MODES = [['IZHOD (OUTPUT)', 'OUTPUT'], ['VHOD (INPUT)', 'INPUT'], ['VHOD s pull-up uporom (INPUT_PULLUP)', 'INPUT_PULLUP']];
  const LEVELS = [['VISOKO (HIGH)', 'HIGH'], ['NIZKO (LOW)', 'LOW']];

  Blockly.Blocks['educode_pin_mode'] = {
    init() {
      this.appendDummyInput()
        .appendField('nastavi pin')
        .appendField(new Blockly.FieldDropdown(PINS), 'PIN')
        .appendField('kot')
        .appendField(new Blockly.FieldDropdown(MODES), 'MODE');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      applyStyle(this, 'scratch_motion');
      this.setTooltip('Nastavi pin kot izhod ali vhod. Za tipko uporabi VHOD s pull-up uporom.');
    }
  };

  Blockly.Blocks['educode_digital_read'] = {
    init() {
      this.appendDummyInput()
        .appendField('pin')
        .appendField(new Blockly.FieldDropdown(PINS), 'PIN')
        .appendField('je')
        .appendField(new Blockly.FieldDropdown(LEVELS), 'LEVEL');
      this.setOutput(true, 'Boolean');
      applyStyle(this, 'scratch_sensing');
      this.setTooltip('Prebere pin (digital read). Pri tipki s pull-up uporom je pritisnjena tipka NIZKO.');
    }
  };

  Blockly.Blocks['educode_if'] = {
    init() {
      this.appendValueInput('COND').setCheck('Boolean').appendField('če');
      this.appendDummyInput().appendField('potem');
      this.appendStatementInput('DO');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      applyStyle(this, 'scratch_control');
      this.setTooltip('Izvede ukaze samo, če je pogoj izpolnjen.');
    }
  };

  Blockly.Blocks['educode_if_else'] = {
    init() {
      this.appendValueInput('COND').setCheck('Boolean').appendField('če');
      this.appendDummyInput().appendField('potem');
      this.appendStatementInput('DO');
      this.appendDummyInput().appendField('sicer');
      this.appendStatementInput('ELSE');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      applyStyle(this, 'scratch_control');
      this.setTooltip('Če je pogoj izpolnjen, izvede prve ukaze, sicer druge.');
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
  function condCode(b) {
    const t = b.getInputTargetBlock('COND');
    return t ? gen.forBlock[t.type](t)[0] : 'false';
  }
  gen.forBlock['educode_digital_read'] = (b) => [`digitalRead(${Number(b.getFieldValue('PIN'))}) == ${b.getFieldValue('LEVEL')}`, 0];
  gen.forBlock['educode_pin_mode'] = (b) => `pinMode(${Number(b.getFieldValue('PIN'))}, ${b.getFieldValue('MODE')});\n`;
  gen.forBlock['educode_if'] = (b) => `if (${condCode(b)}) {\n${gen.statementToCode(b, 'DO')}}\n`;
  gen.forBlock['educode_if_else'] = (b) =>
    `if (${condCode(b)}) {\n${gen.statementToCode(b, 'DO')}} else {\n${gen.statementToCode(b, 'ELSE')}}\n`;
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
  function collectPins(block, pins, modes) {
    for (let b = block; b; b = b.getNextBlock()) {
      if (b.type === 'educode_digital_write') pins.add(Number(b.getFieldValue('PIN')));
      if (b.type === 'educode_pin_mode') modes.add(Number(b.getFieldValue('PIN')));
      for (const input of b.inputList) {
        if (input.type === Blockly.NEXT_STATEMENT && input.connection && input.connection.targetBlock()) {
          collectPins(input.connection.targetBlock(), pins, modes);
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
    const modes = new Set();
    if (firstBlock) collectPins(firstBlock, pins, modes);
    const body = firstBlock ? indent(gen.blockToCode(firstBlock), 1) : '';
    const pinModes = [...pins].filter((p) => !modes.has(p)).sort((a, b) => a - b).map((p) => `  pinMode(${p}, OUTPUT);\n`).join('');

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
      } else if (b.type === 'educode_pin_mode') {
        steps.push({ op: 'mode', pin: 'D' + Number(b.getFieldValue('PIN')), mode: b.getFieldValue('MODE') });
      } else if (b.type === 'educode_if' || b.type === 'educode_if_else') {
        const c = b.getInputTargetBlock('COND');
        steps.push({
          op: 'if',
          cond: c && c.type === 'educode_digital_read' ? { pin: 'D' + Number(c.getFieldValue('PIN')), level: c.getFieldValue('LEVEL') === 'HIGH' ? 1 : 0 } : null,
          then: chainToSteps(b.getInputTargetBlock('DO'), pins),
          else: b.type === 'educode_if_else' ? chainToSteps(b.getInputTargetBlock('ELSE'), pins) : []
        });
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
