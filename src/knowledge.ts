import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export interface Topic {
  id: string;
  file: string; // posix-style path relative to the knowledge dir
  /** Human-readable name from the file's first `# ` heading (falls back to the id). Shown to users instead of the id. */
  title: string;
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
  /** Rewrites topic ids (`203_model-tuning`) and bare topic numbers (203) to topic titles, for text shown to models and users. */
  humanize(text: string): string;
}

const MAX_FILE_BYTES = 1_000_000;
const ENTRY = /^\s*[-*]\s*\[([^\]]+)\]\(([^)]+)\)\s*(?:[-–—:]\s*(.*))?$/;

/** Reads every .md file under `dir` (recursive, hidden files skipped) into a posix-path -> text map. Empty if `dir` is missing. */
export function readMarkdownDir(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  if (dir && existsSync(dir)) for (const f of walk(dir, dir)) files[f] = readFileSync(join(dir, f), 'utf8');
  return files;
}

export function loadKnowledge(dir: string): Knowledge {
  return knowledgeFromFiles(readMarkdownDir(dir));
}

/** Same as loadKnowledge but from an in-memory map (posix path -> text); used by the Worker, which has no filesystem. */
export function knowledgeFromFiles(files: Record<string, string>): Knowledge {
  const topics: Topic[] = [];
  for (const f of Object.keys(files).sort()) {
    const base = f.toLowerCase();
    if (base === 'readme.md' || base === 'index.md') continue; // root placeholder / index are not topics
    const content = files[f]!;
    const id = f.replace(/\.md$/i, '');
    topics.push({ id, file: f, title: /^#\s+(.+?)\s*$/m.exec(content)?.[1] ?? id, content });
  }
  const byId = new Map<string, Topic>();
  const byFile = new Map<string, Topic>();
  for (const t of topics) {
    byId.set(t.id.toLowerCase(), t);
    byFile.set(t.file.toLowerCase(), t);
  }
  // Titles are accepted as topic names too (after ids, so an id always wins).
  for (const t of topics) if (!byId.has(t.title.toLowerCase())) byId.set(t.title.toLowerCase(), t);
  const humanize = makeHumanizer(topics);

  const indexText: string | undefined = files['INDEX.md'];
  if (indexText !== undefined) {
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
      const plain = q.trim().replace(/^["'`“”]+|["'`“”]+$/g, '');
      const key = normalize(plain).replace(/\.md$/i, '');
      return byId.get(key) ?? byId.get(plain.toLowerCase());
    },
    isEmpty: () => topics.length === 0,
    renderIndex: () => {
      if (indexText && indexText.trim()) return indexText.trim();
      return topics.map((t) => `- ${t.title}${t.summary ? ' - ' + t.summary : ''}`).join('\n');
    },
    humanize,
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

/**
 * Knowledge files cross-reference each other as `NNN_slug` or by bare number ("Monitoring (302)", "see 303").
 * The user cannot open the knowledge base, so served text names topics by title only:
 * `303_upgrade-testing` and bare 303 become "Upgrade testing"; "Monitoring (302)" becomes "Monitoring".
 * Bare numbers are rewritten only when they are the number of an existing NNN_ topic.
 */
function makeHumanizer(topics: Topic[]): (text: string) => string {
  const byId = new Map<string, string>();
  const byNum = new Map<string, string>();
  for (const t of topics) {
    byId.set(t.id, t.title);
    const m = /^(\d{3})_/.exec(t.id);
    if (m) byNum.set(m[1]!, t.title);
  }
  if (!byId.size) return (s) => s;
  const nums = [...byNum.keys()].join('|');
  const bare = nums ? new RegExp(`(?<![\\w.$%/-])(${nums})(?![\\w%/])`, 'g') : null;
  const paren = nums ? new RegExp(` \\((${nums})\\)`, 'g') : null;
  return (text) => {
    let s = text.replace(/`(\d{3}_[a-z0-9-]+)`/g, (m, id: string) => (byId.has(id) ? `"${byId.get(id)}"` : m));
    if (paren) s = s.replace(paren, '');
    if (bare) s = s.replace(bare, (_m, n: string) => `"${byNum.get(n)}"`);
    return s;
  };
}

export function validTopicList(k: Knowledge): string {
  return k.topics.map((t) => (t.title === t.id ? t.id : `"${t.title}"`)).join(', ');
}
