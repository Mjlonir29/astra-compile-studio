# AstraCompile Studio — Mini IDE with Compiler Integration

<p align="center">
  <strong>An interactive, browser-based Mini IDE with a complete multi-phase compiler pipeline, Automata &amp; Parsing Labs, and Assembler / Macro / Loader Workbench.</strong>
</p>

Built with **React + TypeScript + Vite + CodeMirror 6** for **Compiler Design (`BTS50114`)** and **Compiler Design Lab (`BTS59118`)**.

---

## Key Highlights

- **100% Client-Side Execution:** No backend or native compiler setup required—compiles, optimizes, visualizes, and executes directly in the browser.
- **Real Code Editor:** Powered by **CodeMirror 6** with custom `MiniC` syntax highlighting, line numbers, inline diagnostic squiggles, click-to-jump error navigation, multi-file workspace (`localStorage`), `.mc` upload/download, and live editor metrics.
- **Full 8-Stage Inspectable Pipeline:** Inspect every intermediate artifact of compilation—Macro expansions, Token Stream + DFA paths, interactive SVG AST, Scoped Symbol Table + SDD evaluations, Three-Address Code (TAC), Quadruples, Triples, Control-Flow Graph (CFG), Multi-pass Optimizer diffs, Graph-Coloring Register Allocation, Target Assembly, and Step-by-Step VM Execution with Call Stack Activation Records.
- **Built-in Syllabus Labs:** Interactive **Regex → NFA → DFA** visualizer, **LL(1) & LR(0)/SLR(1)** parser generator & tracer, and **1/2-Pass Macro Processor, 1/2-Pass Assembler, and Absolute/Relocating/Direct-Linking Loaders**.

---

## Architecture Overview

```mermaid
flowchart LR
    SRC["MiniC Source Code"] --> PRE["0. Preprocessor (#define / #ifdef)"]
    PRE --> LEX["1. DFA Lexer (Tokens)"]
    LEX --> PAR["2. Predictive Parser (AST & BNF)"]
    PAR --> SEM["3. Semantic & Symbol Table (SDD)"]
    SEM --> ICG["4. ICG (TAC, Quads, Triples)"]
    ICG --> OPT["5. CFG & Multi-Pass Optimizer"]
    OPT --> REG["6. RegAlloc (R0–R7) & Target ASM"]
    REG --> VM["7. Virtual Machine & Call Stack"]
```

---

## Syllabus Mapping (`BTS50114` & `BTS59118`)

| Course & Module | Syllabus Topic | Implementation in AstraCompile Studio |
| :--- | :--- | :--- |
| **Theory M1** | Phases of compilation, Analysis–Synthesis model, Preprocessor | Live 8-stage pipeline bar + `#define`, `#undef`, `#ifdef`/`#else`/`#endif` Preprocessor |
| **Theory M2 & Lab M3/M4** | Regular expressions, NFA/DFA, Scanner ignoring whitespace & comments | **Automata Lab** (Thompson ε-NFA & Subset DFA SVG + simulation) & DFA-driven Lexer |
| **Theory M3 & Lab M5** | CFGs, FIRST/FOLLOW, LL(1), LR(0)/SLR(1), BNF, AST generation | **Parsing Lab** (LL(1) & SLR(1) tables + stack trace) & Interactive Pan/Zoom SVG AST |
| **Theory M4 & Lab M1** | SDD attribute flow, Symbol Table (CRUD), Run-time Activation Records | Scoped Symbol Table (`insert`/`modify`/`search`/`display`), SDD log, VM Call Stack Debugger |
| **Theory M4** | ICG (TAC/Quadruples/Triples), Control-Flow Graph, Code Optimization | CFG SVG diagram + Constant Folding, Constant/Copy Prop, Algebraic, Peephole & DCE passes |
| **Theory M5 & Lab M5** | Liveness, Register Allocation, Target Code Generation, Data Abstraction | Liveness intervals, Graph-Coloring Interference Graph (`R0–R7`), Target Assembly, `struct` support |
| **Lab M1 & M2** | 1/2-Pass Assembler, 1/2-Pass Macro Processor, Abs / Reloc / DLL Loaders | **Assembler & Loaders Workbench** (`MNT`/`MDT`/`ALA`, `LOCCTR`, `SYMTAB`, `H/T/M/E`, `ESTAB`) |

---

## The `MiniC` Language

`MiniC` supports a clean C-like syntax built to showcase every compiler phase:

- **Types:** `int`, `float`, `bool`, `string`, `void`, fixed arrays (`int arr[6];`), and `struct` definitions (`struct Point { int x; int y; }`)
- **Preprocessor:** `#define`, `#undef`, `#ifdef`, `#ifndef`, `#else`, `#endif`
- **Comments:** `// single-line` and `/* multi-line */`
- **Control Flow:** `if / else`, `while`, `for`, functions with recursion and `return`
- **I/O:** `print(...)` and interactive `input(...)`

### Built-in Example Presets
1. `fibonacci.mc` — Recursive Fibonacci, `#define` macros, and Call Stack frames
2. `quicksort_arrays.mc` — Array sorting with nested loops & Control-Flow Graph
3. `structs_and_types.mc` — Struct fields, member access, and type checking
4. `optimizer_showcase.mc` — Constant folding, algebraic identities, `#ifdef`, and DCE
5. `interactive_input.mc` — Interactive runtime `input()` prompt & `while` loop
6. `error_diagnostics.mc` — Semantic error detection & click-to-jump diagnostics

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
│   ├── vm.ts               # Stack/Activation-Record VM & step snapshot recorder
│   ├── pipeline.ts         # Full compilation orchestrator with phase timings
│   └── examples.ts         # Built-in MiniC example programs
├── labs/
│   ├── automata.ts         # Regex -> Postfix -> Thompson NFA -> Subset DFA engine
│   ├── parsingLab.ts       # CFG -> FIRST/FOLLOW -> LL(1) & LR(0)/SLR(1) engine
│   └── cousins.ts          # 1/2-Pass Macro Processor, Assembler & Loaders engine
├── components/
│   ├── CodeEditor.tsx      # CodeMirror 6 editor with MiniC highlighting & lints
│   ├── FileExplorer.tsx    # Workspace file manager & text metrics
│   ├── ConsolePanel.tsx    # Output console, stdin prompt & clickable diagnostics
│   ├── SyllabusMapModal.tsx# Direct module-to-feature navigation modal
│   ├── inspector/          # Lexer, SVG AST, Symbol Table, IR/CFG, Codegen, Debugger
│   └── labs/               # Automata Lab, Parsing Lab & Cousins Workbench UIs
└── tests/
    ├── compiler.test.ts    # Compiler pipeline & VM tests
    └── labs.test.ts        # Automata, Parsing & Assembler/Loader tests
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18`
- **npm** `>= 9`

### Installation & Run

```bash
git clone <your-repo-url>
cd astra-compile-ide
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build & Tests

```bash
# Type-check and build production bundle
npm run build

# Run unit tests (Vitest)
npm test
```

---

## License

Created for academic project submission in **B.Tech CSE — Compiler Design (`BTS50114` / `BTS59118`)**.
