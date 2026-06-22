---
trigger: always_on
---

## Code Style & Structure
### TypeScript Defaults
- Use TypeScript strict mode with `strict: true` in `tsconfig.json` — enables `strictNullChecks`, `noImplicitAny`, and other safety checks.
- Use `const` by default; `let` only when reassignment is needed. Never use `var`.
- Use `interface` for object shapes that may be extended and `type` for unions, intersections, and mapped types.
- Prefer `unknown` over `any` — it forces type narrowing before use and catches bugs at compile time.
- Avoid `any` — use `unknown` with type guards when the type is truly unknown.
- Use discriminated unions for state management over boolean flags.
- Prefer small, focused functions under 30 lines. Extract helpers when logic grows.
- Use `readonly` for arrays and properties that should not be mutated.
- Prefer explicit return types on exported functions for documentation and faster type-checking.

### Node.js Modern Built-ins
- Use `--env-file` instead of `dotenv` for loading environment variables.
- Use `node:` prefix for all built-in modules (`node:fs`, `node:path`, `node:crypto`).
- Use `fs/promises` over callback-based `fs` APIs.
- Use `structuredClone()` instead of `JSON.parse(JSON.stringify())`.
- Use `crypto.randomUUID()` instead of `uuid` package.
- Use `AbortController` for cancellable operations.
- Use `node:util.parseArgs()` instead of `commander`/`yargs` for simple CLIs.
- Use `node:worker_threads` for CPU-intensive tasks.
- Use `node:stream/promises` pipeline for stream processing.
- Prefer top-level `await` in ESM modules.
- Use `--experimental-strip-types` (Node 22+) for direct TypeScript execution.

### Google TypeScript Style Guide
- Use Google-style JSDoc docstrings for every public module, class, function, and method.
- Annotate all functions, methods, class members, and variables with specific TypeScript types.
- Structure docstrings with Args, Returns, and Throws sections for parameters, return values, and exceptions.
- Use `interface` for object shapes and `type` for unions/aliases: `interface User { id: string; name: string }` vs `type Status = 'active' | 'inactive'`.
- Write `@param` and `@returns` JSDoc for all public APIs: `/** @param id - User identifier. @returns The user record or null if not found. */`.
- Annotate return types explicitly on public APIs: `async function fetchUser(id: string): Promise<User | null>` — never rely on inference for exported functions.
- Prefer `unknown` over `any`; narrow with type guards: `if (typeof val === 'string') { processString(val); }`.

### Functional Patterns
- Prefer pure functions: given the same inputs, always return the same output with no side effects.
- Use immutable data structures; avoid mutating variables or objects after creation.
- Favor function composition and pipelines over deeply nested logic.
- Use higher-order functions (map, filter, reduce) instead of manual loops for collection transformations.
- Separate side effects (I/O, network, state) from pure computation; push effects to the edges of your program.
- Prefer declarative code that describes *what* to compute rather than *how* to compute it step by step.
- Use closures and partial application to create reusable, configurable function factories.
- Prefer pure functions and immutable data structures.
- Use function composition and higher-order functions over imperative loops.
- Minimize side effects; isolate I/O at the boundaries of the application.
