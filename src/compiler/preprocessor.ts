import { CompilerDiagnostic, MacroDef, MacroExpansion, PreprocessResult } from './types';

/**
 * Stage 0 (Compiler Cousin): Preprocessor
 * Supports #define NAME VALUE, #undef NAME, #ifdef NAME, #ifndef NAME, #else, #endif.
 * Preserves line numbering by replacing directive lines with blank lines so diagnostics remain accurate.
 */
export function runPreprocessor(source: string): PreprocessResult {
  const lines = source.split(/\r?\n/);
  const macros = new Map<string, MacroDef>();
  const expansions: MacroExpansion[] = [];
  const diagnostics: CompilerDiagnostic[] = [];
  const outLines: string[] = [];

  // Stack of conditional compilation blocks: { active: whether emitting, branchTaken: whether any branch matched }
  const condStack: { parentActive: boolean; active: boolean; branchTaken: boolean }[] = [];

  const isCurrentlyActive = () =>
    condStack.length === 0 ? true : condStack[condStack.length - 1].active;

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i];
    const trimmed = raw.trim();

    if (trimmed.startsWith('#')) {
      outLines.push(''); // preserve exact line numbers
      const match = trimmed.match(/^#(\w+)(?:\s+(.*))?$/);
      if (!match) {
        diagnostics.push({
          phase: 'preprocessor',
          severity: 'error',
          message: `Malformed preprocessor directive: ${trimmed}`,
          line: lineNum,
          col: 1,
        });
        continue;
      }

      const directive = match[1];
      const rest = (match[2] ?? '').trim();

      if (directive === 'ifdef' || directive === 'ifndef') {
        const name = rest.split(/\s+/)[0];
        if (!name) {
          diagnostics.push({
            phase: 'preprocessor',
            severity: 'error',
            message: `#${directive} requires a macro identifier`,
            line: lineNum,
            col: 1,
          });
          condStack.push({ parentActive: isCurrentlyActive(), active: false, branchTaken: true });
          continue;
        }
        const defined = macros.has(name);
        const cond = directive === 'ifdef' ? defined : !defined;
        const parentActive = isCurrentlyActive();
        condStack.push({
          parentActive,
          active: parentActive && cond,
          branchTaken: cond,
        });
      } else if (directive === 'else') {
        if (condStack.length === 0) {
          diagnostics.push({
            phase: 'preprocessor',
            severity: 'error',
            message: `Unexpected #else without matching #ifdef/#ifndef`,
            line: lineNum,
            col: 1,
          });
          continue;
        }
        const top = condStack[condStack.length - 1];
        top.active = top.parentActive && !top.branchTaken;
        top.branchTaken = true;
      } else if (directive === 'endif') {
        if (condStack.length === 0) {
          diagnostics.push({
            phase: 'preprocessor',
            severity: 'error',
            message: `Unexpected #endif without matching #ifdef/#ifndef`,
            line: lineNum,
            col: 1,
          });
          continue;
        }
        condStack.pop();
      } else if (directive === 'define') {
        if (!isCurrentlyActive()) continue;
        const defMatch = rest.match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\s+(.*))?$/);
        if (!defMatch) {
          diagnostics.push({
            phase: 'preprocessor',
            severity: 'error',
            message: `Invalid #define syntax`,
            line: lineNum,
            col: 1,
          });
          continue;
        }
        const name = defMatch[1];
        const value = (defMatch[2] ?? '1').trim();
        macros.set(name, { name, value, line: lineNum });
      } else if (directive === 'undef') {
        if (!isCurrentlyActive()) continue;
        const name = rest.split(/\s+/)[0];
        if (name) macros.delete(name);
      } else {
        diagnostics.push({
          phase: 'preprocessor',
          severity: 'warning',
          message: `Unknown preprocessor directive '#${directive}' ignored`,
          line: lineNum,
          col: 1,
        });
      }
      continue;
    }

    if (!isCurrentlyActive()) {
      outLines.push('');
      continue;
    }

    // Substitute defined macros outside string literals and comments
    let processed = raw;
    if (macros.size > 0) {
      processed = substituteMacrosOutsideStrings(raw, macros, (macro, original, expanded) => {
        expansions.push({ line: lineNum, macro, original, expanded });
      });
    }
    outLines.push(processed);
  }

  if (condStack.length > 0) {
    diagnostics.push({
      phase: 'preprocessor',
      severity: 'error',
      message: `Unterminated #ifdef/#ifndef directive (missing #endif)`,
      line: lines.length,
      col: 1,
    });
  }

  return {
    code: outLines.join('\n'),
    macros: Array.from(macros.values()),
    expansions,
    diagnostics,
  };
}

function substituteMacrosOutsideStrings(
  line: string,
  macros: Map<string, MacroDef>,
  onExpand: (macro: string, original: string, expanded: string) => void
): string {
  let result = '';
  let i = 0;

  while (i < line.length) {
    const ch = line[i];
    // Preserve comments verbatim
    if (ch === '/' && line[i + 1] === '/') {
      result += line.slice(i);
      break;
    }
    // Preserve string literals verbatim
    if (ch === '"') {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === '"') {
          j++;
          break;
        }
        j++;
      }
      result += line.slice(i, j);
      i = j;
      continue;
    }

    // Identifier candidate
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      const def = macros.get(word);
      if (def) {
        onExpand(def.name, word, def.value);
        result += def.value;
      } else {
        result += word;
      }
      i = j;
      continue;
    }

    result += ch;
    i++;
  }

  return result;
}
