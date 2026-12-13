// What tests/horse-body.test.ts takes from node:crypto (the project carries no
// @types/node; see node-fs.d.ts): a file's bytes as a sha256.
declare module 'node:crypto' {
  export function createHash(kind: string): { update(data: Uint8Array): { digest(as: 'hex'): string } };
}
