import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { loadKnowledge, validTopicList, type Knowledge } from './knowledge.js';

export const REVIEW_AREAS = ['dev-setup', 'design', 'safety', 'operations'] as const;
export type ReviewArea = (typeof REVIEW_AREAS)[number];
export type ClaudifyMode = 'existing' | 'new';
export const CALLERS = ['user', 'architect'] as const;
export type Caller = (typeof CALLERS)[number];

const MAX_FILE_BYTES = 1_000_000;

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

function readIf(dir: string, file: string): string | undefined {
  const p = join(dir, file);
  return existsSync(p) && statSync(p).size <= MAX_FILE_BYTES ? readFileSync(p, 'utf8') : undefined;
}

/** `dir` undefined (or missing) gives an empty set: tools then say the playbook is not installed. */
export function loadPlaybooks(dir?: string): Playbooks {
  const templates = loadKnowledge(dir ? join(dir, 'templates') : '');
  const reviewAreas: Partial<Record<ReviewArea, string>> = {};
  const pb: Playbooks = {
    reviewAreas,
    templates,
    allText: () => '',
  };
  if (dir) {
    pb.suggest = readIf(dir, 'suggest.md');
    pb.review = readIf(dir, 'review.md');
    pb.claudify = readIf(dir, 'claudify.md');
    pb.architect = readIf(dir, 'architect.md');
    for (const a of REVIEW_AREAS) {
      const t = readIf(dir, `review/${a}.md`);
      if (t !== undefined) reviewAreas[a] = t;
    }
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

export function suggest(persona: string, pb: Playbooks, goal?: string, caller?: Caller, titles = ''): string {
  if (!pb.suggest) return notInstalled('suggest');
  return frame(persona, goal, 'What the user wants to build', pb.suggest, titles, callerRules(pb, caller));
}

export function review(
  persona: string,
  pb: Playbooks,
  areas?: ReviewArea[],
  focus?: string,
  caller?: Caller,
  titles = '',
): string {
  if (!pb.review) return notInstalled('review');
  const wanted = areas && areas.length ? REVIEW_AREAS.filter((a) => areas.includes(a)) : [...REVIEW_AREAS];
  const lists = wanted.map((a) => pb.reviewAreas[a] ?? `## Checklist: ${a}\n${notInstalled(`review/${a}`)}`);
  const skipped = REVIEW_AREAS.filter((a) => !wanted.includes(a));
  const scope = skipped.length
    ? `## Scope\nChecklists included: ${wanted.join(', ')}. Not included (say so in the report): ${skipped.join(', ')}.`
    : '';
  return frame(persona, focus, 'Review focus from the user', pb.review, scope, ...lists, titles, callerRules(pb, caller));
}

export function claudify(
  persona: string,
  pb: Playbooks,
  mode: ClaudifyMode,
  findings?: string,
  templateIds?: string[],
  caller?: Caller,
  titles = '',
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
    titles,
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
