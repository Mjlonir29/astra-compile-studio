import { CompilerDiagnostic, LexerResult, Token, TokenType } from './types';

const KEYWORDS = new Set(['struct', 'if', 'else', 'while', 'for', 'return', 'print', 'input']);
const TYPES = new Set(['int', 'float', 'bool', 'string', 'void']);
const BOOLS = new Set(['true', 'false']);

const TWO_CHAR_OPS = new Set(['==', '!=', '<=', '>=', '&&', '||']);
const ONE_CHAR_OPS = new Set(['=', '+', '-', '*', '/', '%', '<', '>', '!', '.']);
const DELIMITERS = new Set(['(', ')', '{', '}', '[', ']', ';', ',']);

/**
 * Stage 1: Lexical Analyzer (Scanner)
 * DFA-driven tokenization tracking line/col, ignoring whitespace & comments,
 * and annotating each token with its DFA transition trace.
 */
export function runLexer(source: string): LexerResult {
  const tokens: Token[] = [];
  const diagnostics: CompilerDiagnostic[] = [];
  let commentsRemoved = 0;
  let whitespaceSkipped = 0;

  let i = 0;
  let line = 1;
  let col = 1;
  let tokenId = 1;

  const peek = (offset = 0) => (i + offset < source.length ? source[i + offset] : '');
  const advance = () => {
    const ch = source[i++];
    if (ch === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  const pushToken = (type: TokenType, lexeme: string, tLine: number, tCol: number, dfaPath: string) => {
    tokens.push({ id: tokenId++, type, lexeme, line: tLine, col: tCol, dfaPath });
  };

  while (i < source.length) {
    const ch = peek();

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      whitespaceSkipped++;
      advance();
      continue;
    }

    // Single-line comment
    if (ch === '/' && peek(1) === '/') {
      commentsRemoved++;
      advance();
      advance();
      while (i < source.length && peek() !== '\n') {
        advance();
      }
      continue;
    }

    // Multi-line comment
    if (ch === '/' && peek(1) === '*') {
      const startLine = line;
      const startCol = col;
      commentsRemoved++;
      advance();
      advance();
      let closed = false;
      while (i < source.length) {
        if (peek() === '*' && peek(1) === '/') {
          advance();
          advance();
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) {
        diagnostics.push({
          phase: 'lexer',
          severity: 'error',
          message: 'Unterminated block comment /* ... */',
          line: startLine,
          col: startCol,
        });
      }
      continue;
    }

    const startLine = line;
    const startCol = col;

    // String literal
    if (ch === '"') {
      advance();
      let value = '';
      let closed = false;
      while (i < source.length) {
        const c = peek();
        if (c === '\n') break;
        if (c === '\\') {
          advance();
          const esc = peek();
          if (esc === 'n') value += '\n';
          else if (esc === 't') value += '\t';
          else if (esc === '"') value += '"';
          else if (esc === '\\') value += '\\';
          else value += esc;
          if (i < source.length) advance();
          continue;
        }
        if (c === '"') {
          advance();
          closed = true;
          break;
        }
        value += advance();
      }
      if (!closed) {
        diagnostics.push({
          phase: 'lexer',
          severity: 'error',
          message: 'Unterminated string literal',
          line: startLine,
          col: startCol,
        });
      } else {
        pushToken('STRING_LITERAL', value, startLine, startCol, 'q0 → q_str_open → q_str_body* → q_accept(STR)');
      }
      continue;
    }

    // Number literal (int or float)
    if (/[0-9]/.test(ch)) {
      let num = '';
      let isFloat = false;
      while (/[0-9]/.test(peek())) {
        num += advance();
      }
      if (peek() === '.' && /[0-9]/.test(peek(1))) {
        isFloat = true;
        num += advance(); // '.'
        while (/[0-9]/.test(peek())) {
          num += advance();
        }
      }
      // Check malformed identifier starting with digit e.g. 12abc
      if (/[A-Za-z_]/.test(peek())) {
        let bad = num;
        while (/[A-Za-z0-9_]/.test(peek())) {
          bad += advance();
        }
        diagnostics.push({
          phase: 'lexer',
          severity: 'error',
          message: `Invalid numeric/identifier token '${bad}'`,
          line: startLine,
          col: startCol,
          endCol: startCol + bad.length,
        });
        continue;
      }
      pushToken(
        isFloat ? 'FLOAT_LITERAL' : 'INT_LITERAL',
        num,
        startLine,
        startCol,
        isFloat
          ? 'q0 → q_digit+ → q_dot → q_digit+ → q_accept(FLOAT)'
          : 'q0 → q_digit+ → q_accept(INT)'
      );
      continue;
    }

    // Identifiers, Keywords, Types, Booleans
    if (/[A-Za-z_]/.test(ch)) {
      let word = '';
      while (/[A-Za-z0-9_]/.test(peek())) {
        word += advance();
      }
      if (KEYWORDS.has(word)) {
        pushToken('KEYWORD', word, startLine, startCol, 'q0 → q_alpha → q_alnum* → q_kw_match → q_accept(KW)');
      } else if (TYPES.has(word)) {
        pushToken('TYPE', word, startLine, startCol, 'q0 → q_alpha → q_alnum* → q_type_match → q_accept(TYPE)');
      } else if (BOOLS.has(word)) {
        pushToken('BOOL_LITERAL', word, startLine, startCol, 'q0 → q_alpha → q_alnum* → q_bool_match → q_accept(BOOL)');
      } else {
        pushToken('IDENTIFIER', word, startLine, startCol, 'q0 → q_alpha → q_alnum* → q_accept(ID)');
      }
      continue;
    }

    // Two-character operators
    const two = ch + peek(1);
    if (TWO_CHAR_OPS.has(two)) {
      advance();
      advance();
      pushToken('OPERATOR', two, startLine, startCol, `q0 → q_op1('${ch}') → q_op2('${two}') → q_accept(OP)`);
      continue;
    }

    // One-character operators
    if (ONE_CHAR_OPS.has(ch)) {
      advance();
      pushToken('OPERATOR', ch, startLine, startCol, `q0 → q_op('${ch}') → q_accept(OP)`);
      continue;
    }

    // Delimiters
    if (DELIMITERS.has(ch)) {
      advance();
      pushToken('DELIMITER', ch, startLine, startCol, `q0 → q_delim('${ch}') → q_accept(DELIM)`);
      continue;
    }

    // Unknown character
    const badChar = advance();
    diagnostics.push({
      phase: 'lexer',
      severity: 'error',
      message: `Unexpected character '${badChar}'`,
      line: startLine,
      col: startCol,
      endCol: startCol + 1,
    });
  }

  pushToken('EOF', '<EOF>', line, col, 'q0 → q_eof → q_halt');

  return {
    tokens,
    commentsRemoved,
    whitespaceSkipped,
    diagnostics,
  };
}
