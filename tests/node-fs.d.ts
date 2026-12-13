// Minimal types for the bits of node:fs, node:path and node:url the tests use
// (tests/gait-clock.test.ts reads src/), so `tsc --noEmit` passes without
// @types/node. Delete this file if @types/node is installed.

declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readFileSync(path: string): Uint8Array;
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
  export function statSync(path: string): { isDirectory(): boolean };
  export function existsSync(path: string): boolean;
}
declare module 'node:os' {
  export function homedir(): string;
}
declare module 'node:path' {
  export function join(...parts: string[]): string;
  export function dirname(path: string): string;
  export function relative(from: string, to: string): string;
}
declare module 'node:url' {
  export function fileURLToPath(url: string): string;
}
declare module 'node:child_process' {
  export function execFileSync(file: string, args: string[], options: { cwd?: string; encoding: 'utf8' }): string;
}
