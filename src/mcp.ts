import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import type { Knowledge } from './knowledge.js';
import { validTopicList } from './knowledge.js';
import { REVIEW_AREAS, claudify, loadPlaybooks, review, suggest, type Playbooks } from './playbooks.js';

export const EMPTY_NOTICE =
  'The Dr. X knowledge base is EMPTY. No architecture decisions, guardrails or preferences are recorded yet. ' +
  'Say so plainly and do not invent or assume any preferences.';

export const BRIEF_DESCRIPTION =
  'Dr. X, the user\'s architect advisor for agentic-AI systems. CALL THIS FIRST, BEFORE answering any planning, ' +
  'architecture or design question, and whenever the user says "dr x", "dr. x", "architect advisor", "plan it with dr x" ' +
  'or "plan with dr x". Returns Dr. X\'s persona, the mandatory response template and the index of the user\'s ' +
  'recorded decisions and preferences. Follow the template in your answer; then use dr_x_read for relevant topics.';

export const READ_DESCRIPTION =
  'Read the user\'s recorded Dr. X knowledge (architecture decisions, guardrails, tuning preferences, monitoring-tool ' +
  'notes) by topic id, as listed in the index returned by dr_x_brief. Call dr_x_brief first. Unknown topics return the ' +
  'list of valid ones.';

export const SUGGEST_DESCRIPTION =
  'Dr. X for a NEW project: call when the user wants to create, start or build something from scratch, or says "dr x suggest". ' +
  'Returns the protocol you carry out yourself: requirements questions, ordered architecture decisions, plan format, ' +
  'approval gate, build and verify steps. Includes the persona rules, so dr_x_brief is not needed first. ' +
  'Dr. X never touches files. Not for existing codebases (use dr_x_review).';

export const REVIEW_DESCRIPTION =
  'Dr. X for an EXISTING project: call when the user asks to review, audit, check, fix, optimize, extend or upgrade a codebase, ' +
  'or says "dr x review". Returns the evidence-based checklists and report format you run against the repo. ' +
  'Analysis is read-only; fixes start only after the user says "approved". Includes the persona rules. ' +
  'Optional areas limit the checklists. Not for new projects (use dr_x_suggest).';

export const CLAUDIFY_DESCRIPTION =
  'Dr. X: make a project Claude Code compatible ("claudify"): CLAUDE.md, ADRs and docs/, .claude/ commands, agents, ' +
  'settings and hooks, .gitignore. mode "existing" retrofits a repo without overwriting; mode "new" is used by dr_x_suggest ' +
  'after approval. Returns steps for you to apply. Pass templates (ids from the first call) to fetch only those templates.';

export function brief(persona: string, k: Knowledge, task?: string): string {
  const parts: string[] = [persona.trim()];
  if (task && task.trim()) parts.push(`## Task from the user\n${task.trim()}`);
  parts.push(
    k.isEmpty() && !k.indexText?.trim()
      ? `## Knowledge index\n${EMPTY_NOTICE}`
      : `## Knowledge index\nUse dr_x_read with these topic ids:\n\n${k.renderIndex()}`,
  );
  return parts.join('\n\n');
}

export function read(k: Knowledge, topics: string[]): string {
  if (k.isEmpty()) return EMPTY_NOTICE;
  const found: string[] = [];
  const unknown: string[] = [];
  const seen = new Set<unknown>();
  for (const q of topics) {
    const t = k.find(q);
    if (!t) unknown.push(q);
    else if (!seen.has(t)) {
      seen.add(t);
      found.push(`# Topic: ${t.id}\n\n${t.content.trim()}`);
    }
  }
  const out = [...found];
  if (unknown.length) {
    out.push(`Unknown topic(s): ${unknown.join(', ')}.\nValid topics: ${validTopicList(k)}`);
  }
  return out.join('\n\n---\n\n');
}

export function loadPersona(file: string): string {
  return readFileSync(file, 'utf8');
}

export function buildServer(persona: string, k: Knowledge, pb: Playbooks = loadPlaybooks()): McpServer {
  const server = new McpServer({ name: 'dr-x', version: '0.2.0' });
  const text = (s: string) => ({ content: [{ type: 'text' as const, text: s }] });
  const ro = { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false };

  server.registerTool(
    'dr_x_brief',
    {
      title: 'Dr. X brief',
      description: BRIEF_DESCRIPTION,
      inputSchema: z.object({
        task: z.string().max(4000).describe('What the user wants planned or decided, in their words.'),
      }),
      annotations: ro,
    },
    async ({ task }) => text(brief(persona, k, task)),
  );

  server.registerTool(
    'dr_x_read',
    {
      title: 'Dr. X read knowledge',
      description: READ_DESCRIPTION,
      inputSchema: z.object({
        topics: z.array(z.string().max(300)).min(1).max(20).describe('Topic ids from the dr_x_brief index.'),
      }),
      annotations: ro,
    },
    async ({ topics }) => text(read(k, topics)),
  );

  server.registerTool(
    'dr_x_suggest',
    {
      title: 'Dr. X suggest (new project)',
      description: SUGGEST_DESCRIPTION,
      inputSchema: z.object({
        goal: z.string().max(4000).describe('What the user wants to build, in their words.'),
      }),
      annotations: ro,
    },
    async ({ goal }) => text(suggest(persona, pb, goal)),
  );

  server.registerTool(
    'dr_x_review',
    {
      title: 'Dr. X review (existing project)',
      description: REVIEW_DESCRIPTION,
      inputSchema: z.object({
        focus: z.string().max(2000).optional().describe('What the user wants reviewed or fixed, in their words.'),
        areas: z
          .array(z.enum(REVIEW_AREAS))
          .max(REVIEW_AREAS.length)
          .optional()
          .describe('Checklists to include. Default: all. dev-setup always applies; the rest are for projects that call a model at runtime.'),
      }),
      annotations: ro,
    },
    async ({ focus, areas }) => text(review(persona, pb, areas, focus)),
  );

  server.registerTool(
    'dr_x_claudify',
    {
      title: 'Dr. X claudify',
      description: CLAUDIFY_DESCRIPTION,
      inputSchema: z.object({
        mode: z.enum(['existing', 'new']).describe('existing: retrofit a repo without overwriting. new: scaffold after the dr_x_suggest plan is approved.'),
        findings: z.string().max(4000).optional().describe('Failing DEV-* check ids and evidence from dr_x_review, if any.'),
        templates: z.array(z.string().max(100)).max(10).optional().describe('Template ids to fetch (instead of the steps).'),
      }),
      annotations: ro,
    },
    async ({ mode, findings, templates }) => text(claudify(persona, pb, mode, findings, templates)),
  );

  server.registerPrompt(
    'dr_x_brief',
    {
      title: 'Plan it with Dr. X',
      description: 'Dr. X architect-advisor brief: persona, response template and knowledge index.',
      argsSchema: z.object({ task: z.string().optional().describe('What to plan') }),
    },
    ({ task }) => ({
      messages: [{ role: 'user' as const, content: { type: 'text' as const, text: brief(persona, k, task) } }],
    }),
  );

  return server;
}
