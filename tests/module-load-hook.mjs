import { writeSync } from 'node:fs';

// Node's ESM loader reports actual loaded workspace modules, not inferred bundle sizes.
export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  const match = url.match(/\/packages\/([^/]+)\/dist\//);
  // The loader thread can stop before asynchronous stderr writes are flushed.
  if (match) writeSync(2, `OS_MODULE:${match[1]}\n`);
  return result;
}
