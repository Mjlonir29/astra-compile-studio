// Compiler Cousins Workbench: Macro Processor (1-Pass & 2-Pass),
// Assembler (1-Pass & 2-Pass + Symbol Table CRUD), and Loaders (Absolute, Relocating, Direct-Linking)

export interface MacroMntEntry {
  index: number;
  name: string;
  mdtIndex: number;
  paramCount: number;
}

export interface MacroMdtEntry {
  index: number;
  line: string;
}

export interface MacroAlaEntry {
  macro: string;
  formal: string;
  actual: string;
}

export interface MacroResult {
  mode: '1-pass' | '2-pass';
  mnt: MacroMntEntry[];
  mdt: MacroMdtEntry[];
  ala: MacroAlaEntry[];
  expandedCode: string;
  errors: string[];
}

export function runMacroProcessor(source: string, mode: '1-pass' | '2-pass'): MacroResult {
  const lines = source.split(/\r?\n/);
  const mnt: MacroMntEntry[] = [];
  const mdt: MacroMdtEntry[] = [];
  const ala: MacroAlaEntry[] = [];
  const errors: string[] = [];

  const macroMap = new Map<string, { mntEntry: MacroMntEntry; params: string[]; body: string[] }>();
  const nonMacroLines: string[] = [];

  let inMacro = false;
  let curName = '';
  let curParams: string[] = [];
  let curBody: string[] = [];

  const recordMacro = (name: string, params: string[], body: string[]) => {
    const mdtStart = mdt.length;
    const header = `${name} ${params.join(', ')}`.trim();
    mdt.push({ index: mdt.length, line: header });
    const indexedBody = body.map((b) => {
      let line = b;
      params.forEach((p, idx) => {
        if (p) line = line.split(p).join(`#${idx + 1}`);
      });
      return line;
    });
    indexedBody.forEach((b) => mdt.push({ index: mdt.length, line: b }));
    mdt.push({ index: mdt.length, line: 'MEND' });
    const entry: MacroMntEntry = {
      index: mnt.length,
      name,
      mdtIndex: mdtStart,
      paramCount: params.length,
    };
    mnt.push(entry);
    macroMap.set(name, { mntEntry: entry, params, body });
  };

  const expandMacroCall = (name: string, args: string[]): string[] | null => {
    const def = macroMap.get(name);
    if (!def) return null;
    def.params.forEach((p, idx) => {
      ala.push({ macro: name, formal: p, actual: args[idx] ?? '' });
    });
    return def.body.map((b) => {
      let out = b;
      def.params.forEach((p, idx) => {
        if (p) out = out.split(p).join(args[idx] ?? '');
      });
      return out;
    });
  };

  if (mode === '2-pass') {
    // Pass 1: Collect MACRO definitions
    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!inMacro && /^MACRO\b/i.test(trimmed)) {
        inMacro = true;
        const rest = trimmed.replace(/^MACRO\b/i, '').trim();
        const parts = rest.split(/\s+/);
        curName = parts[0] ?? '';
        curParams = parts
          .slice(1)
          .join(' ')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        curBody = [];
        continue;
      }
      if (inMacro) {
        if (/^MEND\b/i.test(trimmed)) {
          recordMacro(curName, curParams, curBody);
          inMacro = false;
        } else if (!curName && trimmed) {
          const parts = trimmed.split(/\s+/);
          curName = parts[0];
          curParams = parts
            .slice(1)
            .join(' ')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        } else {
          curBody.push(raw);
        }
        continue;
      }
      nonMacroLines.push(raw);
    }
    if (inMacro) errors.push(`Unterminated MACRO '${curName}' (missing MEND)`);

    // Pass 2: Expand macro calls
    const expanded: string[] = [];
    for (const raw of nonMacroLines) {
      const trimmed = raw.trim();
      if (!trimmed) {
        expanded.push(raw);
        continue;
      }
      const tokens = trimmed.split(/\s+/);
      const maybeName = tokens[0];
      if (macroMap.has(maybeName)) {
        const args = tokens
          .slice(1)
          .join(' ')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        expanded.push(...(expandMacroCall(maybeName, args) ?? [raw]));
      } else {
        expanded.push(raw);
      }
    }

    return { mode, mnt, mdt, ala, expandedCode: expanded.join('\n'), errors };
  } else {
    // 1-Pass: Interleaved definition & immediate expansion
    const expanded: string[] = [];
    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!inMacro && /^MACRO\b/i.test(trimmed)) {
        inMacro = true;
        const rest = trimmed.replace(/^MACRO\b/i, '').trim();
        const parts = rest.split(/\s+/);
        curName = parts[0] ?? '';
        curParams = parts
          .slice(1)
          .join(' ')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        curBody = [];
        continue;
      }
      if (inMacro) {
        if (/^MEND\b/i.test(trimmed)) {
          recordMacro(curName, curParams, curBody);
          inMacro = false;
        } else if (!curName && trimmed) {
          const parts = trimmed.split(/\s+/);
          curName = parts[0];
          curParams = parts
            .slice(1)
            .join(' ')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        } else {
          curBody.push(raw);
        }
        continue;
      }
      const tokens = trimmed.split(/\s+/);
      if (tokens[0] && macroMap.has(tokens[0])) {
        const args = tokens
          .slice(1)
          .join(' ')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        expanded.push(...(expandMacroCall(tokens[0], args) ?? [raw]));
      } else {
        expanded.push(raw);
      }
    }
    if (inMacro) errors.push(`Unterminated MACRO '${curName}' (missing MEND)`);
    return { mode, mnt, mdt, ala, expandedCode: expanded.join('\n'), errors };
  }
}

export interface AsmSymbol {
  symbol: string;
  addressHex: string;
  addressDec: number;
  defined: boolean;
  forwardRefs?: string[];
}

export interface AsmLineResult {
  lineNo: number;
  locHex: string;
  label: string;
  opcode: string;
  operand: string;
  objectCode: string;
}

export interface AssemblerResult {
  mode: '1-pass' | '2-pass';
  programName: string;
  startAddrHex: string;
  programLengthHex: string;
  symtab: AsmSymbol[];
  lines: AsmLineResult[];
  objectRecords: string[];
  errors: string[];
}

const OPTAB: Record<string, string> = {
  LDA: '00',
  LDX: '04',
  LDL: '08',
  STA: '0C',
  STX: '10',
  STL: '14',
  ADD: '18',
  SUB: '1C',
  MUL: '20',
  DIV: '24',
  COMP: '28',
  TIX: '2C',
  JEQ: '30',
  JGT: '34',
  JLT: '38',
  J: '3C',
  JSUB: '48',
  RSUB: '4C',
  RD: 'D8',
  WD: 'DC',
  TD: 'E0',
  MOV: '50',
  PUSH: '54',
  POP: '58',
  CALL: '48',
  RET: '4C',
  SYS_OUT: 'E4',
};

const DIRECTIVES = new Set(['START', 'END', 'WORD', 'RESW', 'RESB', 'BYTE']);

const toHex = (n: number, pad = 4) => n.toString(16).toUpperCase().padStart(pad, '0');

export function runAssembler(source: string, mode: '1-pass' | '2-pass'): AssemblerResult {
  const rawLines = source.split(/\r?\n/);
  const errors: string[] = [];
  const symtabMap = new Map<string, AsmSymbol>();
  let programName = 'PROG';
  let startAddr = 0;
  let locctr = 0;

  interface ParsedAsm {
    lineNo: number;
    label: string;
    opcode: string;
    operand: string;
    loc: number;
    size: number;
  }

  const parsed: ParsedAsm[] = [];

  const parseLine = (raw: string): { label: string; opcode: string; operand: string } | null => {
    const noComment = raw.split(';')[0].trim();
    if (!noComment) return null;
    const parts = noComment.split(/\s+/);
    if (parts.length === 1) {
      return { label: '', opcode: parts[0].toUpperCase(), operand: '' };
    }
    const firstUp = parts[0].toUpperCase();
    if (OPTAB[firstUp] || DIRECTIVES.has(firstUp)) {
      return { label: '', opcode: firstUp, operand: parts.slice(1).join(' ') };
    }
    return {
      label: parts[0].replace(/:$/, ''),
      opcode: (parts[1] ?? '').toUpperCase(),
      operand: parts.slice(2).join(' '),
    };
  };

  // Pass 1 (or single pass tracking)
  for (let i = 0; i < rawLines.length; i++) {
    const p = parseLine(rawLines[i]);
    if (!p) continue;

    if (p.opcode === 'START') {
      programName = p.label || 'PROG';
      startAddr = parseInt(p.operand || '0', 16) || 0;
      locctr = startAddr;
      parsed.push({ lineNo: i + 1, ...p, loc: locctr, size: 0 });
      continue;
    }

    const lineLoc = locctr;
    if (p.label) {
      const existing = symtabMap.get(p.label);
      if (existing && existing.defined) {
        errors.push(`Line ${i + 1}: Duplicate symbol '${p.label}'`);
      } else {
        symtabMap.set(p.label, {
          symbol: p.label,
          addressHex: toHex(lineLoc),
          addressDec: lineLoc,
          defined: true,
          forwardRefs: existing?.forwardRefs,
        });
      }
    }

    let size = 0;
    if (p.opcode === 'END') {
      parsed.push({ lineNo: i + 1, ...p, loc: lineLoc, size: 0 });
      break;
    } else if (OPTAB[p.opcode]) {
      size = 3;
      // In 1-pass mode, record forward reference if operand symbol not yet defined
      if (mode === '1-pass' && p.operand) {
        const symName = p.operand.split(',')[0].trim();
        if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(symName) && !symtabMap.has(symName)) {
          symtabMap.set(symName, {
            symbol: symName,
            addressHex: '????',
            addressDec: -1,
            defined: false,
            forwardRefs: [toHex(lineLoc + 1)],
          });
        } else if (symtabMap.has(symName) && !symtabMap.get(symName)!.defined) {
          symtabMap.get(symName)!.forwardRefs?.push(toHex(lineLoc + 1));
        }
      }
    } else if (p.opcode === 'WORD') {
      size = 3;
    } else if (p.opcode === 'RESW') {
      size = 3 * (parseInt(p.operand, 10) || 0);
    } else if (p.opcode === 'RESB') {
      size = parseInt(p.operand, 10) || 0;
    } else if (p.opcode === 'BYTE') {
      if (p.operand.startsWith("C'") && p.operand.endsWith("'")) {
        size = p.operand.length - 3;
      } else if (p.operand.startsWith("X'") && p.operand.endsWith("'")) {
        size = Math.ceil((p.operand.length - 3) / 2);
      } else {
        size = 1;
      }
    } else {
      errors.push(`Line ${i + 1}: Unknown opcode '${p.opcode}'`);
    }

    parsed.push({ lineNo: i + 1, ...p, loc: lineLoc, size });
    locctr += size;
  }

  const progLen = Math.max(0, locctr - startAddr);

  // Pass 2: Generate Object Code + Text/Modification Records
  const lines: AsmLineResult[] = [];
  const textItems: { loc: number; code: string }[] = [];
  const modRecords: string[] = [];

  for (const p of parsed) {
    let obj = '';
    if (OPTAB[p.opcode]) {
      const opHex = OPTAB[p.opcode];
      if (!p.operand) {
        obj = `${opHex}0000`;
      } else {
        const parts = p.operand.split(',').map((s) => s.trim());
        const symName = parts[0];
        const indexed = parts[1]?.toUpperCase() === 'X';
        if (/^\d+$/.test(symName)) {
          const val = parseInt(symName, 10) + (indexed ? 0x8000 : 0);
          obj = `${opHex}${toHex(val)}`;
        } else {
          const sym = symtabMap.get(symName);
          if (!sym || !sym.defined) {
            errors.push(`Line ${p.lineNo}: Undefined symbol '${symName}'`);
            obj = `${opHex}0000`;
          } else {
            const addr = sym.addressDec + (indexed ? 0x8000 : 0);
            obj = `${opHex}${toHex(addr)}`;
            modRecords.push(`M^${toHex(p.loc + 1, 6)}^04`);
          }
        }
      }
      textItems.push({ loc: p.loc, code: obj });
    } else if (p.opcode === 'WORD') {
      const val = parseInt(p.operand, 10) || 0;
      obj = toHex(val & 0xffffff, 6);
      textItems.push({ loc: p.loc, code: obj });
    } else if (p.opcode === 'BYTE') {
      if (p.operand.startsWith("C'") && p.operand.endsWith("'")) {
        const chars = p.operand.slice(2, -1);
        obj = chars
          .split('')
          .map((c) => toHex(c.charCodeAt(0), 2))
          .join('');
      } else if (p.operand.startsWith("X'") && p.operand.endsWith("'")) {
        obj = p.operand.slice(2, -1).toUpperCase();
      } else {
        obj = toHex(parseInt(p.operand, 10) || 0, 2);
      }
      textItems.push({ loc: p.loc, code: obj });
    }

    lines.push({
      lineNo: p.lineNo,
      locHex: toHex(p.loc),
      label: p.label,
      opcode: p.opcode,
      operand: p.operand,
      objectCode: obj,
    });
  }

  // Pack Object Program Records
  const objectRecords: string[] = [];
  objectRecords.push(`H^${programName.padEnd(6, ' ').slice(0, 6)}^${toHex(startAddr, 6)}^${toHex(progLen, 6)}`);

  let curStart = -1;
  let curCodes: string[] = [];
  let curByteLen = 0;

  const flushText = () => {
    if (curCodes.length > 0) {
      objectRecords.push(`T^${toHex(curStart, 6)}^${toHex(curByteLen, 2)}^${curCodes.join('^')}`);
      curCodes = [];
      curByteLen = 0;
      curStart = -1;
    }
  };

  for (const item of textItems) {
    const byteLen = item.code.length / 2;
    if (curStart === -1) {
      curStart = item.loc;
    } else if (item.loc !== curStart + curByteLen || curByteLen + byteLen > 30) {
      flushText();
      curStart = item.loc;
    }
    curCodes.push(item.code);
    curByteLen += byteLen;
  }
  flushText();
  objectRecords.push(...modRecords);
  objectRecords.push(`E^${toHex(startAddr, 6)}`);

  return {
    mode,
    programName,
    startAddrHex: toHex(startAddr),
    programLengthHex: toHex(progLen),
    symtab: Array.from(symtabMap.values()),
    lines,
    objectRecords,
    errors,
  };
}

export interface LoaderMemoryCell {
  addressHex: string;
  bytes: string;
  source: string;
}

export interface EstabEntry {
  controlSection: string;
  symbol: string;
  addressHex: string;
  lengthHex: string;
}

export interface LoaderResult {
  kind: 'absolute' | 'relocating' | 'direct-linking';
  execStartHex: string;
  estab: EstabEntry[];
  memoryMap: LoaderMemoryCell[];
  logs: string[];
}

export function runLoader(
  kind: 'absolute' | 'relocating' | 'direct-linking',
  objectRecords: string[],
  relocateAddrHex = '4000',
  secondaryModuleRecords?: string[]
): LoaderResult {
  const logs: string[] = [];
  const estab: EstabEntry[] = [];
  const mem = new Map<number, { byte: string; source: string }>();

  const loadAddr = parseInt(relocateAddrHex || '0', 16) || 0;
  let execStart = loadAddr;

  if (kind === 'absolute') {
    for (const rec of objectRecords) {
      const parts = rec.split('^');
      if (parts[0] === 'H') {
        logs.push(`Absolute Loader: Program '${parts[1].trim()}' origin 0x${parts[2]}, length 0x${parts[3]}`);
      } else if (parts[0] === 'T') {
        let addr = parseInt(parts[1], 16);
        const bytesHex = parts.slice(3).join('');
        for (let i = 0; i < bytesHex.length; i += 2) {
          mem.set(addr++, { byte: bytesHex.slice(i, i + 2), source: 'T-record' });
        }
        logs.push(`Loaded T-record at 0x${parts[1]} (${bytesHex.length / 2} bytes)`);
      } else if (parts[0] === 'E') {
        execStart = parseInt(parts[1], 16) || 0;
        logs.push(`Execution jumps to 0x${toHex(execStart, 6)}`);
      }
    }
  } else if (kind === 'relocating') {
    let origStart = 0;
    for (const rec of objectRecords) {
      const parts = rec.split('^');
      if (parts[0] === 'H') {
        origStart = parseInt(parts[2], 16) || 0;
        logs.push(`Relocating '${parts[1].trim()}' from 0x${toHex(origStart)} -> 0x${toHex(loadAddr)} (offset +0x${toHex(loadAddr - origStart)})`);
      } else if (parts[0] === 'T') {
        const offset = loadAddr - origStart;
        let addr = parseInt(parts[1], 16) + offset;
        const bytesHex = parts.slice(3).join('');
        for (let i = 0; i < bytesHex.length; i += 2) {
          mem.set(addr++, { byte: bytesHex.slice(i, i + 2), source: 'Relocated T' });
        }
      } else if (parts[0] === 'M') {
        const offset = loadAddr - origStart;
        const modAddr = parseInt(parts[1], 16) + offset;
        const b0 = mem.get(modAddr)?.byte ?? '00';
        const b1 = mem.get(modAddr + 1)?.byte ?? '00';
        const oldVal = parseInt(b0 + b1, 16);
        const newVal = (oldVal + offset) & 0xffff;
        const newHex = toHex(newVal, 4);
        mem.set(modAddr, { byte: newHex.slice(0, 2), source: 'M-patched' });
        mem.set(modAddr + 1, { byte: newHex.slice(2, 4), source: 'M-patched' });
        logs.push(`Patched M-record at 0x${toHex(modAddr)}: 0x${toHex(oldVal)} -> 0x${newHex}`);
      } else if (parts[0] === 'E') {
        execStart = (parseInt(parts[1], 16) || 0) + (loadAddr - origStart);
      }
    }
  } else {
    // Direct-Linking Loader (Pass 1: ESTAB, Pass 2: Load & Resolve External References)
    const modules = [objectRecords, ...(secondaryModuleRecords ? [secondaryModuleRecords] : [])];
    const symAddr = new Map<string, number>();
    let csAddr = loadAddr;

    // Pass 1
    for (const mod of modules) {
      let csName = 'CS';
      let csLen = 0;
      for (const rec of mod) {
        const parts = rec.split('^');
        if (parts[0] === 'H') {
          csName = parts[1].trim();
          csLen = parseInt(parts[3], 16) || 0;
          symAddr.set(csName, csAddr);
          estab.push({
            controlSection: csName,
            symbol: '(CS)',
            addressHex: toHex(csAddr, 6),
            lengthHex: toHex(csLen, 6),
          });
        } else if (parts[0] === 'D') {
          for (let i = 1; i + 1 < parts.length; i += 2) {
            const sym = parts[i].trim();
            const rel = parseInt(parts[i + 1], 16) || 0;
            symAddr.set(sym, csAddr + rel);
            estab.push({
              controlSection: csName,
              symbol: sym,
              addressHex: toHex(csAddr + rel, 6),
              lengthHex: '—',
            });
          }
        }
      }
      csAddr += csLen;
    }
    logs.push(`Pass 1 complete: ESTAB populated with ${estab.length} entries`);

    // Pass 2
    csAddr = loadAddr;
    for (const mod of modules) {
      let csLen = 0;
      let origStart = 0;
      for (const rec of mod) {
        const parts = rec.split('^');
        if (parts[0] === 'H') {
          origStart = parseInt(parts[2], 16) || 0;
          csLen = parseInt(parts[3], 16) || 0;
        } else if (parts[0] === 'T') {
          let addr = csAddr + (parseInt(parts[1], 16) - origStart);
          const bytesHex = parts.slice(3).join('');
          for (let i = 0; i < bytesHex.length; i += 2) {
            mem.set(addr++, { byte: bytesHex.slice(i, i + 2), source: 'DLL Text' });
          }
        } else if (parts[0] === 'M') {
          const modAddr = csAddr + (parseInt(parts[1], 16) - origStart);
          const symToken = parts[3] ?? '';
          const sign = symToken.startsWith('-') ? -1 : 1;
          const symName = symToken.replace(/^[+-]/, '').trim();
          const delta = symName ? (symAddr.get(symName) ?? 0) * sign : csAddr - origStart;
          const b0 = mem.get(modAddr)?.byte ?? '00';
          const b1 = mem.get(modAddr + 1)?.byte ?? '00';
          const oldVal = parseInt(b0 + b1, 16);
          const newVal = (oldVal + delta) & 0xffff;
          const newHex = toHex(newVal, 4);
          mem.set(modAddr, { byte: newHex.slice(0, 2), source: `DLL M(${symName || 'CS'})` });
          mem.set(modAddr + 1, { byte: newHex.slice(2, 4), source: `DLL M(${symName || 'CS'})` });
          logs.push(`Pass 2 resolved 0x${toHex(modAddr)} using '${symName || 'CS'}' -> 0x${newHex}`);
        }
      }
      csAddr += csLen;
    }
  }

  // Group contiguous bytes into 4-byte memory rows for crisp visualization
  const sortedAddrs = Array.from(mem.keys()).sort((a, b) => a - b);
  const memoryMap: LoaderMemoryCell[] = [];
  for (let i = 0; i < sortedAddrs.length; ) {
    const start = sortedAddrs[i];
    const rowBytes: string[] = [];
    const sources = new Set<string>();
    let cur = start;
    while (i < sortedAddrs.length && sortedAddrs[i] === cur && rowBytes.length < 4) {
      const cell = mem.get(cur)!;
      rowBytes.push(cell.byte);
      sources.add(cell.source);
      cur++;
      i++;
    }
    memoryMap.push({
      addressHex: toHex(start, 6),
      bytes: rowBytes.join(' '),
      source: Array.from(sources).join(', '),
    });
  }

  return {
    kind,
    execStartHex: toHex(execStart, 6),
    estab,
    memoryMap,
    logs,
  };
}

export const MACRO_PRESET = `MACRO INCR &VAL, &STEP
    LDA &VAL
    ADD &STEP
    STA &VAL
MEND

PROG START 1000
    INCR ALPHA, ONE
    INCR BETA, TWO
ALPHA WORD 5
BETA  WORD 10
ONE   WORD 1
TWO   WORD 2
    END 1000`;

export const ASSEMBLER_PRESET = `COPY  START 1000
FIRST LDA   ALPHA
      ADD   BETA
      STA   GAMMA
      COMP  LIMIT
      JLT   FIRST
      RSUB
ALPHA WORD  5
BETA  WORD  12
GAMMA RESW  1
LIMIT WORD  20
MSG   BYTE  C'OK'
      END   1000`;

export const DLL_SECONDARY_PRESET = [
  'H^SUBMOD^000000^000009',
  'D^HELPER^000003',
  'T^000000^09^000000^180000^4C0000',
  'E^000000',
];
