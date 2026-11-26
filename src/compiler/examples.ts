export interface ExampleFile {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  code: string;
}

export const DEFAULT_EXAMPLES: ExampleFile[] = [
  {
    id: 'fibonacci.mc',
    name: 'fibonacci.mc',
    title: 'Recursive Fibonacci + Macros',
    subtitle: 'Preprocessor, Recursion, Call Stack & Optimization',
    code: `// Demonstrates Preprocessor (#define), Recursion, Scopes & Activation Records
#define LIMIT 7
#define GREETING "AstraCompile Fibonacci Sequence:"

int fib(int n) {
    if (n <= 1) {
        return n;
    }
    return fib(n - 1) + fib(n - 2);
}

int main() {
    print(GREETING);
    int bonus = 2 * 3 + 0; // Optimizer folds 2*3+0 -> 6
    for (int i = 0; i < LIMIT; i = i + 1) {
        int val = fib(i);
        print("fib(" + i + ") = " + val);
    }
    print("Constant-folded bonus = " + bonus);
    return 0;
}
`,
  },
  {
    id: 'quicksort_arrays.mc',
    name: 'quicksort_arrays.mc',
    title: 'Array Bubble Sort + CFG',
    subtitle: 'Arrays, Nested Loops, Basic Blocks & Control-Flow Graph',
    code: `// Demonstrates Arrays, Nested Loops & Control-Flow Graph (CFG) generation
int main() {
    int arr[6];
    arr[0] = 42;
    arr[1] = 15;
    arr[2] = 8;
    arr[3] = 99;
    arr[4] = 23;
    arr[5] = 4;

    int n = 6;
    for (int i = 0; i < n - 1; i = i + 1) {
        for (int j = 0; j < n - i - 1; j = j + 1) {
            if (arr[j] > arr[j + 1]) {
                int tmp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = tmp;
            }
        }
    }

    print("Sorted Array:");
    for (int k = 0; k < n; k = k + 1) {
        print(arr[k]);
    }
    return 0;
}
`,
  },
  {
    id: 'structs_and_types.mc',
    name: 'structs_and_types.mc',
    title: 'Structs & Type System',
    subtitle: 'Data Abstraction, Member Access & Symbol Offsets',
    code: `// Demonstrates Structs (Data Abstraction), Float Widening & Semantic Checks
struct Point {
    int x;
    int y;
}

int manhattan(Point a, Point b) {
    int dx = a.x - b.x;
    int dy = a.y - b.y;
    if (dx < 0) dx = -dx;
    if (dy < 0) dy = -dy;
    return dx + dy;
}

int main() {
    Point p1;
    p1.x = 3;
    p1.y = 7;

    Point p2;
    p2.x = 10;
    p2.y = 2;

    int dist = manhattan(p1, p2);
    print("Manhattan distance = " + dist);
    return 0;
}
`,
  },
  {
    id: 'optimizer_showcase.mc',
    name: 'optimizer_showcase.mc',
    title: 'Optimizer Showcase',
    subtitle: 'Constant Folding, Propagation, Algebraic & Dead Code',
    code: `// Open the "IR & Optimizer" tab to inspect Before vs After transformations!
#define DEBUG_MODE

int compute(int x) {
    int a = 10 + 20 * 2;       // Constant folding -> 50
    int b = x * 1 + 0;         // Algebraic identities -> x
    int c = b * 0;             // Zero annihilation -> 0
    int unused = 123 + 456;    // Unused temp eliminated
#ifdef DEBUG_MODE
    print("Debug active! folded a = " + a);
#else
    print("Release mode");
#endif
    return a + b + c;
}

int main() {
    int ans = compute(15);
    print("Result = " + ans);
    return 0;
}
`,
  },
  {
    id: 'interactive_input.mc',
    name: 'interactive_input.mc',
    title: 'Interactive Factorial (I/O)',
    subtitle: 'Runtime Stdin Prompt + While Loop',
    code: `// Interactive I/O Demo: VM pauses for user input in the Console!
int factorial(int n) {
    int res = 1;
    while (n > 1) {
        res = res * n;
        n = n - 1;
    }
    return res;
}

int main() {
    int n = input("Enter a number (e.g. 5):");
    int f = factorial(n);
    print(n + "! = " + f);
    return 0;
}
`,
  },
  {
    id: 'error_diagnostics.mc',
    name: 'error_diagnostics.mc',
    title: 'Error Diagnostics Demo',
    subtitle: 'Test Semantic Type Checking & Undeclared Detection',
    code: `// Click any diagnostic in the Console to jump directly to the line!
int add(int a, int b) {
    return a + b;
}

int main() {
    int x = "wrong_type";
    int y = undeclaredVar + 5;
    int z = add(10);
    print(x + y + z);
    return 0;
}
`,
  },
];
