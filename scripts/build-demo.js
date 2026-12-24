// Builds the static demo into dist/: the frontend, switched to in-browser data.
import { cp, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../frontend', import.meta.url));
const output = fileURLToPath(new URL('../dist', import.meta.url));

await rm(output, { recursive: true, force: true });
await cp(source, output, { recursive: true });
await writeFile(`${output}/js/config.js`, "export const DATA_SOURCE = 'mock';\n");
console.log('Demo built in dist/');
