# AstraCompile — Interactive Compiler Workbench & MiniC IDE

<p align="center">
  <strong>A browser-native MiniC IDE with an 8-stage compiler pipeline, live AST &amp; Control-Flow Graph visualizers, Regex-to-DFA engine, LL(1)/SLR(1) parser generator, and macro/assembler/loader toolchain.</strong>
</p>

Built with **React**, **TypeScript**, **Vite**, and **CodeMirror 6**.


---

## Highlights

- **100% Client-Side Compiler Engine:** Compiles, optimizes, visualizes, and executes directly in the browser with zero backend dependencies.
- **Zen 2-Pane IDE Workspace:** Tabbed file bar, resizable split-pane divider, CodeMirror 6 syntax highlighting, inline diagnostic squiggles, adjustable font sizing (`A-` / `A+`), `Ctrl+K` quick-jump command palette, collapsible console, and dark/light themes.
- **Full 8-Stage Inspectable Pipeline:**
  1. **Preprocessor:** `#define`, `#undef`, `#ifdef`, `#ifndef`, `#else`, `#endif` with expansion tracking.
  2. **DFA Lexer:** Strips comments & whitespace, tracks `line:col`, and records DFA state paths.
  3. **LL(1) Predictive Parser:** Builds an annotated AST from `MiniC` BNF rules with interactive pan/zoom SVG visualization.
  4. **Semantic Analyzer & Symbol Table:** Scoped symbol table (`insert`, `modify`, `search`, `display`), type/arity checking, and SDD attribute logs.
  5. **Intermediate Code Generator:** Emits Three-Address Code (TAC), Quadruples, and Triples.
  6. **Multi-Pass Optimizer & CFG:** Constant folding, constant/copy propagation, algebraic simplification, peephole optimization, dead-code elimination, and SVG Basic Block Control-Flow Graphs.
  7. **Register Allocation & Codegen:** Live-variable intervals, Graph-Coloring Interference Graph (`R0–R7`), and target assembly output.
  8. **Stack-Frame Virtual Machine:** Step-by-step execution replay inspecting Activation Records (call stack, parameters, locals, return IP), globals, and interactive `input()` / `print()`.
- **Standalone Toolchain Suites:**
  - **Automata Studio:** Regex → Postfix → Thompson ε-NFA → Subset-Constructed DFA with SVG graphs and string simulation.
  - **Parser Generator:** Arbitrary CFG analyzer computing `FIRST` / `FOLLOW`, `LL(1)` table + trace, `LR(0)` canonical item sets, and `SLR(1)` `ACTION`/`GOTO` shift-reduce traces.
  - **Assembler & Loaders:** 1-pass/2-pass Macro Processor (`MNT`, `MDT`, `ALA`), 1-pass/2-pass Assembler (`LOCCTR`, `SYMTAB`, `H/T/M/E` object records), and Absolute, Relocating, and Direct-Linking Loaders (`ESTAB` + memory map).
- **Markdown Report Export:** Export a complete `.md` compilation report (source, symbol table, optimized TAC, assembly) in one click.

---

## Architecture Pipeline

```mermaid
flowchart LR
    SRC["MiniC Source"] --> PRE["0. Preprocessor"]
    PRE --> LEX["1. DFA Lexer"]
    LEX --> PAR["2. Predictive Parser (AST)"]
    PAR --> SEM["3. Semantic & Symbol Table"]
    SEM --> ICG["4. ICG (TAC / Quads)"]
    ICG --> OPT["5. CFG & Optimizer"]
    OPT --> REG["6. RegAlloc & Target ASM"]
    REG --> VM["7. Virtual Machine"]
```

---

## The `MiniC` Language

- **Types:** `int`, `float`, `bool`, `string`, `void`, fixed-size arrays (`int arr[6];`), and `struct` declarations (`struct Point { int x; int y; }`)
- **Preprocessor:** `#define`, `#undef`, `#ifdef`, `#ifndef`, `#else`, `#endif`
- **Comments:** `// single-line` and `/* multi-line */`
- **Control Flow & Functions:** `if / else`, `while`, `for`, recursive functions, `return`, `print(...)`, `input(...)`

---

## Project Structure

```text
src/
├── compiler/
│   ├── types.ts            # Shared AST, Token, Symbol, TAC, CFG, Codegen & VM types
│   ├── preprocessor.ts     # Macro definitions & conditional compilation
│   ├── lexer.ts            # DFA-driven scanner with line:col & DFA path trace
│   ├── parser.ts           # Predictive recursive-descent parser & AST builder
│   ├── semantic.ts         # Scoped Symbol Table, SDD logs & type checker
│   ├── icg.ts              # Three-Address Code, Quadruples & Triples generator
│   ├── cfgAndOptimizer.ts  # Basic Blocks, CFG builder & multi-pass TAC optimizer
│   ├── codegen.ts          # Liveness, Graph-Coloring RegAlloc & Target Assembly
│   ├── vm.ts               # Activation-Record VM & step snapshot recorder
│   ├── pipeline.ts         # Full compilation orchestrator with phase timings
│   └── examples.ts         # Built-in MiniC presets
├── labs/
│   ├── automata.ts         # Regex -> Postfix -> Thompson NFA -> Subset DFA engine
│   ├── parsingLab.ts       # CFG -> FIRST/FOLLOW -> LL(1) & LR(0)/SLR(1) engine
│   └── cousins.ts          # 1/2-Pass Macro Processor, Assembler & Loaders engine
├── components/
│   ├── LandingPage.tsx     # Interactive overview & live compiler sandbox
│   ├── CodeEditor.tsx      # CodeMirror 6 editor with MiniC highlighting & lints
│   ├── EditorFileTabs.tsx  # Tabbed file bar, font-size controls & import/export
│   ├── ConsolePanel.tsx    # Collapsible output console, stdin prompt & diagnostics
│   ├── CommandPalette.tsx  # Ctrl+K quick-jump command palette
│   ├── SyllabusMapModal.tsx# System Architecture & quick-launch demos modal
│   ├── inspector/          # Lexer, SVG AST, Symbol Table, IR/CFG, Codegen, Debugger
│   └── labs/               # Automata Studio, Parser Generator & Assembler/Loaders
└── tests/
    ├── compiler.test.ts    # Compiler pipeline & VM unit tests
    └── labs.test.ts        # Automata, Parsing & Assembler/Loader tests
```

---

## Getting Started

```bash
git clone https://github.com/Mjlonir29/astra-compile-studio.git
cd astra-compile-studio
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build & Test

```bash
npm run build
npm test
```

---

## License

MIT
