# Mini IDE with Compiler Integration (`AstraCompile`)

<p align="center">
  <strong>Browser-Native MiniC IDE with an 8-Stage Compiler Pipeline, Interactive AST &amp; Control-Flow Graph Visualizers, Automata Studio (NFA/DFA), LL(1)/SLR(1) Parser Generator, and Macro/Assembler/Loader Toolchain.</strong>
</p>

<p align="center">
  <b>Brainware University</b> • School of Engineering • Department of Computer Science &amp; Engineering<br/>
  B.Tech in Computer Science &amp; Engineering (2024) • Semester – V<br/>
  <b>Course Code:</b> <code>BTS59118</code> — <b>Compiler Design Lab</b> (3P • 1.5 Credits • 45P Hours)
</p>

Built with **React 18**, **TypeScript**, **Vite**, and **CodeMirror 6**.

---

## Submitted By — Group 12

| Group | Roll Number | Student Name | Project Title |
| :--- | :--- | :--- | :--- |
| Group 12 | `BWU/BTS/24/409` | **SUMIT MALVIYA** | Mini IDE with Compiler Integration |
| Group 12 | `BWU/BTS/24/410` | **SAYANI DAS** | Mini IDE with Compiler Integration |
| Group 12 | `BWU/BTS/24/411` | **SNEHA CHAKRABORTY** | Mini IDE with Compiler Integration |
| Group 12 | `BWU/BTS/24/412` | **KAUSHIK SHARMA** | Mini IDE with Compiler Integration |

---

## `BTS59118` — Compiler Design Lab Syllabus Alignment

Every module and Course Outcome (`CO1–CO5`) prescribed in **Compiler Design Lab (`BTS59118`)** is directly implemented and demonstrable live inside this workbench:

| Module | `BTS59118` Syllabus Experiment / Topic | Course Outcome | Implemented Feature in `AstraCompile` |
| :--- | :--- | :--- | :--- |
| **Module I** *(9H)* | Symbol table (`create`, `insert`, `modify`, `search`, `display`); Pass 1 &amp; Pass 2 of Two-Pass Assembler; Single-Pass Assembler | `CO1`, `CO2` | **Assembler &amp; Loaders Suite** (`src/labs/cousins.ts`) with full `SYMTAB` CRUD, `LOCCTR`, backpatching, and `H^T^M^E` object records + scoped IDE Symbol Table (`src/compiler/semantic.ts`) |
| **Module II** *(9H)* | Two-Pass &amp; Single-Pass Macro Processor; Absolute Loader, Relocating Loader, and Pass 1/2 Direct-Linking Loader | `CO2` | **Macro Processor** (`MNT`, `MDT`, `ALA`) and **Loaders** (Absolute, `M`-record Relocating, and Direct-Linking `ESTAB` + simulated Memory Map) |
| **Module III** *(9H)* | Simple text editor (insert/delete character, word, line); NFAs &amp; DFAs recognizing identifiers, constants, and operators | `CO3` | **CodeMirror 6 MiniC Editor** + **Automata Studio** (`src/labs/automata.ts`): Regex → Postfix → Thompson ε-NFA → Subset-Constructed DFA + character-by-character trace |
| **Module IV** *(6H)* | Lexical analyzer ignoring redundant spaces, tabs, newlines, and comments (`//`, `/* ... */`) | `CO4` | **Stage 1 DFA Lexer** (`src/compiler/lexer.ts`) tracking `line:col`, stripped whitespace/comment telemetry, and per-token DFA transition paths |
| **Module V** *(12H)* | Predictive Parser, bottom-up (`LR(0)`/`SLR(1)`) parser, BNF rules → Abstract Syntax Tree, and machine/target code generation from AST | `CO5` | **Stage 2 LL(1) Parser + SVG AST** (`src/compiler/parser.ts`), **Parsing Studio** (`src/labs/parsingLab.ts`: `FIRST`/`FOLLOW`, LL(1) table, `LR(0)` items, `SLR(1)` trace), and **Stages 4–6 Codegen** |

---

## Lab Exam Quick-Demo Guide (`BTS59118`)

During the practical examination or viva, each lab requirement can be demonstrated directly from the top navigation bar:

1. **Text Editor, Lexer &amp; Scanner (`M3`, `M4`):** Open **IDE** → load `fibonacci.mc` → inspect **1. Lexer** tab to verify comment/whitespace removal counts and per-token DFA paths, plus inline CodeMirror diagnostics on `error_diagnostics.mc`.
2. **Automata (`M3`):** Open **Automata** → test regex `(a|b)*abb` or identifier/number patterns → inspect Thompson NFA, Subset DFA, and step-by-step string acceptance.
3. **Syntax Analysis, Predictive &amp; Bottom-Up Parsing (`M5`):** Open **Parsers** → switch between `LL(1)` Predictive Parsing Table + Stack Trace and `LR(0)`/`SLR(1)` Canonical Item Sets + Shift-Reduce Trace; open **IDE → 2. AST** for the live `MiniC` BNF tree.
4. **Symbol Table, Macro Processor, Assemblers &amp; Loaders (`M1`, `M2`):** Open **Assembler** → run 1-pass/2-pass Macro (`MNT`/`MDT`/`ALA`), 1-pass/2-pass Assembler (`SYMTAB` CRUD + `H^T^M^E` records), and Absolute / Relocating / Direct-Linking Loaders (`ESTAB`).
5. **IR, Optimization, CFG, Register Allocation &amp; VM Execution (`M5`):** Open **IDE** → load `optimizer_showcase.mc` (inspect **4. IR &amp; CFG** showing `24%` TAC reduction via constant folding, algebraic simplification, propagation, peephole &amp; DCE), inspect **5. Codegen** (`R0–R7` Graph Coloring &amp; Target ASM), and step through Activation Records in **6. Debugger**.

---

## Key Features &amp; Architecture

- **100% Client-Side TypeScript Engine:** Zero backend or local GCC/Flex/Yacc installation required; compiles, optimizes, visualizes, and executes directly in the browser.
- **2-Pane Resizable IDE Workspace:** File tabs (`fibonacci.mc`, `quicksort_arrays.mc`, `structs_and_types.mc`, `optimizer_showcase.mc`, `interactive_input.mc`, `error_diagnostics.mc`), draggable split divider, CodeMirror 6 highlighting &amp; lint squiggles, font-size controls (`A-` / `A+`), `Ctrl+K` command palette, collapsible console with `input()` stdin queue, and Aurora (Dark) / Daylight (Light) themes.
- **Full 8-Stage Inspectable Pipeline (`src/compiler/`):**
  - `0. Preprocessor` (`#define`, `#undef`, `#ifdef`, `#ifndef`, `#else`, `#endif`)
  - `1. DFA Lexer` (comment/whitespace filtering, `line:col`, DFA transition path)
  - `2. LL(1) Predictive Parser` (`MINIC_BNF_GRAMMAR`, panic-mode recovery, interactive SVG AST)
  - `3. Semantic Analyzer` (scoped Symbol Table, byte offsets, `int -> float` widening, SDD trace logs)
  - `4. Intermediate Code Generator` (TAC, Quadruples, Triples)
  - `5. Multi-Pass Optimizer &amp; CFG` (Constant Folding, Algebraic Simplification, Copy Propagation, Peephole, Dead-Code Elimination, SVG Basic Blocks)
  - `6. RegAlloc &amp; Codegen` (Liveness intervals, Interference Graph, Greedy Coloring `R0–R7` with `[BP-k]` spilling, Target Assembly)
  - `7. Stack-Frame Virtual Machine` (Activation Records, recursion frames, interactive `input()`/`print()`, `5000`-cycle infinite-loop guard)
- **One-Click Report Export:** Export a `.md` compilation report directly from the IDE toolbar.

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

## Verified Benchmarks &amp; Test Results

### Preset Compilation Telemetry

| Preset File | Tokens | Symbols | TAC Optimization | CFG Structure | Target ASM | VM Execution |
| :--- | :---: | :---: | :--- | :--- | :---: | :--- |
| `fibonacci.mc` | `103` | `6` | `38 -> 36` (`5%`) | `9` blocks / `11` edges | `54` | `486` cycles (`fib(0..6)`) |
| `quicksort_arrays.mc` | `184` | `7` | `54 -> 54` (`0%`) | `13` blocks / `14` edges | `67` | `419` cycles (sorted `4..99`) |
| `structs_and_types.mc` | `127` | `10` | `37 -> 37` (`0%`) | `8` blocks / `8` edges | `52` | `31` cycles (`Manhattan = 12`) |
| `optimizer_showcase.mc` | `79` | `8` | `25 -> 19` (`24%`) | `4` blocks / `3` edges | `30` | `15` cycles (`a=50`, `res=65`) |
| `interactive_input.mc` | `71` | `6` | `24 -> 24` (`0%`) | `7` blocks / `7` edges | `37` | `47` cycles (`n=5 -> 120`) |
| `error_diagnostics.mc` | `55` | `7` | Halted at Stage 3 | `0` blocks (errors) | `0` | Halted cleanly (`3+` diagnostics) |

### Automated Vitest Suite (`npm test`)

- **`src/tests/compiler.test.ts` (`7/7` passing):** Recursive Fibonacci + `#define`, Array sort + CFG, Structs (`Point`), Optimizer + `#ifdef`, Interactive `input()` VM pause/resume, Semantic diagnostics, Interference graph &amp; Target ASM.
- **`src/tests/labs.test.ts` (`5/5` passing):** Regex `(a|b)*abb` NFA/DFA, `FIRST`/`FOLLOW` + LL(1) trace, `LR(0)`/`SLR(1)` trace, 1/2-pass Macro Processor, 2-pass Assembler + Absolute/Relocating/Direct-Linking Loaders.
- **Total:** `2` test files, `12/12` tests passing.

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

## Submission Documents Included

- `Mini_IDE_with_Compiler_Integration_Group12_Report.docx` — Complete project report
- `Mini_IDE_with_Compiler_Integration_Group12_Presentation.pptx` — 13-slide defense deck

---

## Getting Started

```bash
git clone https://github.com/Mjlonir29/astra-compile-studio.git
cd astra-compile-studio
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build &amp; Test

```bash
npm run build
npm test
```

---

## License

MIT
