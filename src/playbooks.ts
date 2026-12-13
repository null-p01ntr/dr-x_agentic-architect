import { knowledgeFromFiles, readMarkdownDir, validTopicList, type Knowledge } from './knowledge.js';

export const REVIEW_AREAS = ['dev-setup', 'design', 'safety', 'operations'] as const;
export type ReviewArea = (typeof REVIEW_AREAS)[number];
export type ClaudifyMode = 'existing' | 'new';
export const CALLERS = ['user', 'architect'] as const;
export type Caller = (typeof CALLERS)[number];


/** Protocol texts the connected agent carries out. Plain markdown, loaded once at startup, read-only. */
export interface Playbooks {
  suggest?: string;
  review?: string;
  reviewAreas: Partial<Record<ReviewArea, string>>;
  claudify?: string;
  /** Extra rules appended when the caller is an architect agent that delegates to worker agents. */
  architect?: string;
  /** File templates (ADR, CLAUDE.md, ...), addressable by id like knowledge topics. */
  templates: Knowledge;
  /** Every playbook and template text joined; used by tests to check coverage. */
  allText(): string;
}

/** `dir` undefined (or missing) gives an empty set: tools then say the playbook is not installed. */
export function loadPlaybooks(dir?: string): Playbooks {
  return playbooksFromFiles(readMarkdownDir(dir ?? ''));
}

/** Same as loadPlaybooks but from an in-memory map (posix path relative to the playbooks dir -> text); used by the Worker. */
export function playbooksFromFiles(files: Record<string, string>): Playbooks {
  const tpl: Record<string, string> = {};
  for (const [k, v] of Object.entries(files)) if (k.startsWith('templates/')) tpl[k.slice('templates/'.length)] = v;
  const templates = knowledgeFromFiles(tpl);
  const reviewAreas: Partial<Record<ReviewArea, string>> = {};
  const pb: Playbooks = {
    reviewAreas,
    templates,
    allText: () => '',
  };
  pb.suggest = files['suggest.md'];
  pb.review = files['review.md'];
  pb.claudify = files['claudify.md'];
  pb.architect = files['architect.md'];
  for (const a of REVIEW_AREAS) {
    const t = files[`review/${a}.md`];
    if (t !== undefined) reviewAreas[a] = t;
  }
  pb.allText = () =>
    [pb.suggest, pb.review, pb.claudify, pb.architect, ...Object.values(reviewAreas), ...templates.topics.map((t) => t.content)]
      .filter((s): s is string => typeof s === 'string')
      .join('\n');
  return pb;
}

/** The persona rules without the planning response template (the tools define their own output formats). */
export function personaRules(persona: string): string {
  const i = persona.search(/^# Response template/m);
  return (i === -1 ? persona : persona.slice(0, i)).trim();
}

const notInstalled = (name: string) =>
  `The Dr. X "${name}" playbook is not installed on this server. Say so plainly and do not improvise the protocol.`;

/** The architect-caller rules, or nothing for a person's own session. */
export function callerRules(pb: Playbooks, caller: Caller = 'user'): string {
  if (caller !== 'architect') return '';
  return pb.architect ?? notInstalled('architect');
}

function frame(persona: string, task: string | undefined, label: string, ...body: string[]): string {
  const parts = [personaRules(persona)];
  if (task && task.trim()) parts.push(`## ${label}\n${task.trim()}`);
  parts.push(...body.map((b) => b.trim()).filter(Boolean));
  return parts.join('\n\n');
}

export function suggest(persona: string, pb: Playbooks, goal?: string, caller?: Caller): string {
  if (!pb.suggest) return notInstalled('suggest');
  return frame(persona, goal, 'What the user wants to build', pb.suggest, callerRules(pb, caller));
}

export function review(
  persona: string,
  pb: Playbooks,
  areas?: ReviewArea[],
  focus?: string,
  caller?: Caller,
): string {
  if (!pb.review) return notInstalled('review');
  const wanted = areas && areas.length ? REVIEW_AREAS.filter((a) => areas.includes(a)) : [...REVIEW_AREAS];
  const lists = wanted.map((a) => pb.reviewAreas[a] ?? `## Checklist: ${a}\n${notInstalled(`review/${a}`)}`);
  const skipped = REVIEW_AREAS.filter((a) => !wanted.includes(a));
  const scope = skipped.length
    ? `## Scope\nChecklists included: ${wanted.join(', ')}. Not included (say so in the report): ${skipped.join(', ')}.`
    : '';
  return frame(persona, focus, 'Review focus from the user', pb.review, scope, ...lists, callerRules(pb, caller));
}

export function claudify(
  persona: string,
  pb: Playbooks,
  mode: ClaudifyMode,
  findings?: string,
  templateIds?: string[],
  caller?: Caller,
): string {
  if (templateIds && templateIds.length) return renderTemplates(pb, templateIds);
  if (!pb.claudify) return notInstalled('claudify');
  const idx = pb.templates.isEmpty()
    ? ''
    : `## Templates\nFetch with dr_x_claudify (same mode) and \`templates: [ids]\`:\n\n${pb.templates.renderIndex()}`;
  return frame(
    persona,
    findings,
    'Findings from dr_x_review (work list)',
    `## Mode\n${mode}`,
    pb.claudify,
    idx,
    callerRules(pb, caller),
  );
}

function renderTemplates(pb: Playbooks, ids: string[]): string {
  if (pb.templates.isEmpty()) return notInstalled('templates');
  const found: string[] = [];
  const unknown: string[] = [];
  const seen = new Set<unknown>();
  for (const q of ids) {
    const t = pb.templates.find(q);
    if (!t) unknown.push(q);
    else if (!seen.has(t)) {
      seen.add(t);
      found.push(`# Template: ${t.id}\n\n${t.content.trim()}`);
    }
  }
  if (unknown.length) found.push(`Unknown template(s): ${unknown.join(', ')}.\nValid templates: ${validTopicList(pb.templates)}`);
  return found.join('\n\n---\n\n');
}
