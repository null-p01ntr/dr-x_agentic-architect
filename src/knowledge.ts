import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export interface Topic {
  id: string;
  file: string; // posix-style path relative to the knowledge dir
  summary?: string;
  content: string;
}

export interface Knowledge {
  topics: Topic[];
  /** Verbatim INDEX.md content if present. */
  indexText?: string;
  /** Resolve a requested topic string to a topic, or undefined. */
  find(query: string): Topic | undefined;
  isEmpty(): boolean;
  /** Index text for display: INDEX.md if present, otherwise generated from the files. */
  renderIndex(): string;
}

const MAX_FILE_BYTES = 1_000_000;
const ENTRY = /^\s*[-*]\s*\[([^\]]+)\]\(([^)]+)\)\s*(?:[-–—:]\s*(.*))?$/;

export function loadKnowledge(dir: string): Knowledge {
  const files = existsSync(dir) ? walk(dir, dir) : [];
  const topics: Topic[] = [];
  for (const f of files) {
    const base = f.toLowerCase();
    if (base === 'readme.md' || base === 'index.md') continue; // root placeholder / index are not topics
    topics.push({ id: f.replace(/\.md$/i, ''), file: f, content: readFileSync(join(dir, f), 'utf8') });
  }
  const byId = new Map<string, Topic>();
  const byFile = new Map<string, Topic>();
  for (const t of topics) {
    byId.set(t.id.toLowerCase(), t);
    byFile.set(t.file.toLowerCase(), t);
  }

  let indexText: string | undefined;
  const indexPath = join(dir, 'INDEX.md');
  if (existsSync(indexPath) && statSync(indexPath).size <= MAX_FILE_BYTES) {
    indexText = readFileSync(indexPath, 'utf8');
    for (const line of indexText.split(/\r?\n/)) {
      const m = ENTRY.exec(line);
      if (!m) continue;
      const [, alias, path, summary] = m;
      const target = byFile.get(normalize(path!));
      if (!target) continue;
      byId.set(alias!.trim().toLowerCase(), target);
      if (summary) target.summary = summary.trim();
    }
  }

  return {
    topics,
    indexText,
    find: (q) => {
      const key = normalize(q).replace(/\.md$/i, '');
      return byId.get(key) ?? byId.get(q.trim().toLowerCase());
    },
    isEmpty: () => topics.length === 0,
    renderIndex: () => {
      if (indexText && indexText.trim()) return indexText.trim();
      return topics.map((t) => `- [${t.id}](${t.file})${t.summary ? ' - ' + t.summary : ''}`).join('\n');
    },
  };
}

function normalize(p: string): string {
  return p.trim().replace(/\\/g, '/').replace(/^\.?\//, '').toLowerCase();
}

function walk(root: string, dir: string): string[] {
  const out: string[] = [];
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

export function validTopicList(k: Knowledge): string {
  return k.topics.map((t) => t.id).join(', ');
}
