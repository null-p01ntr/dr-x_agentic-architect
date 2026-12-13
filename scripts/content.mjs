import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const MAX_FILE_BYTES = 1_000_000;

function walk(root, dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(root, full));
    else if (e.isFile() && /\.md$/i.test(e.name) && statSync(full).size <= MAX_FILE_BYTES) {
      out.push(relative(root, full).split(sep).join('/'));
    }
  }
  return out.sort();
}

function readDir(dir) {
  const files = {};
  for (const f of walk(dir, dir)) files[f] = readFileSync(join(dir, f), 'utf8');
  return files;
}

/** Collects everything the server serves, with the same rules as the disk loaders in src/. */
export function collectContent(root) {
  return {
    persona: readFileSync(join(root, 'persona/persona.md'), 'utf8'),
    knowledge: readDir(join(root, 'knowledge')),
    playbooks: readDir(join(root, 'playbooks')),
  };
}
