import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import type { Knowledge } from './knowledge.js';
import { validTopicList } from './knowledge.js';
import { CALLERS, REVIEW_AREAS, callerRules, claudify, loadPlaybooks, review, suggest, type Caller, type Playbooks } from './playbooks.js';
import { ICON_DATA_URI } from './icon.js';

export const EMPTY_NOTICE =
  'The Dr. X knowledge base is EMPTY. No architecture decisions, guardrails or preferences are recorded yet. ' +
  'Say so plainly and do not invent or assume any preferences.';

export const BRIEF_DESCRIPTION =
  'Dr. X, the user\'s architect advisor for agentic-AI systems. Returns Dr. X\'s rules, the answer format and the index ' +
  'of the user\'s recorded architecture decisions and preferences. Use it before answering a planning, architecture or ' +
  'design question about an agentic-AI system, and when the user says "dr x", "dr. x", "architect advisor", ' +
  '"plan it with dr x" or "plan with dr x". Call it once per task, then read the relevant topics with dr_x_read. ' +
  'Not for general coding questions. For a whole new project use dr_x_suggest, for an existing codebase dr_x_review.';

export const READ_DESCRIPTION =
  'Read the user\'s recorded Dr. X knowledge (architecture decisions, guardrails, tuning, testing and monitoring rules) ' +
  'by topic name. Names come from the dr_x_brief index or from the protocol of dr_x_suggest, dr_x_review or dr_x_claudify. ' +
  'Up to 20 topics per call; ask for several at once. Unknown names return the list of valid ones.';

export const CALLER_DESCRIPTION =
  'Who is calling. "user" (default): a person\'s own session. "architect": an agent that delegates work to worker ' +
  'agents; adds rules for relaying questions and approvals to the user and for compact worker handoffs and reports.';

export const SUGGEST_DESCRIPTION =
  'Dr. X for a new project: use it when the user wants to create, start or build something from scratch, or says "dr x suggest". ' +
  'Returns the protocol you carry out yourself: requirements questions, ordered architecture decisions, plan format, ' +
  'approval gate, build and verify steps. Includes the Dr. X rules, so dr_x_brief is not needed first. ' +
  'Dr. X never touches files. Not for existing codebases (use dr_x_review).';

export const REVIEW_DESCRIPTION =
  'Dr. X for an existing project: use it when the user asks to review, audit, check, fix, optimize, extend or upgrade a codebase, ' +
  'or says "dr x review". Returns the evidence-based checklists and report format you run against the repo. ' +
  'Analysis is read-only; fixes start only after the user says "approved". Includes the Dr. X rules. ' +
  'Optional areas limit the checklists. Not for new projects (use dr_x_suggest).';

export const CLAUDIFY_DESCRIPTION =
  'Dr. X: make a project Claude Code compatible ("claudify"): CLAUDE.md, ADRs and docs/, .claude/ commands, agents, ' +
  'settings and hooks, .gitignore. mode "existing" retrofits a repo without overwriting; mode "new" is used by dr_x_suggest ' +
  'after approval. Returns steps for you to apply. Pass templates (ids from the first call) to fetch only those templates.';

export function brief(persona: string, k: Knowledge, task?: string, pb?: Playbooks, caller?: Caller): string {
  const parts: string[] = [persona.trim()];
  if (task && task.trim()) parts.push(`## Task from the user\n${task.trim()}`);
  parts.push(
    k.isEmpty() && !k.indexText?.trim()
      ? `## Knowledge index\n${EMPTY_NOTICE}`
      : `## Knowledge index\nRead topics with dr_x_read by these names:\n\n${k.renderIndex()}`,
  );
  if (pb) parts.push(callerRules(pb, caller));
  return k.humanize(parts.filter(Boolean).join('\n\n'));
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
      const body = t.content.trim().replace(/^#\s+.+\n+/, (h) => (h.trim() === `# ${t.title}` ? '' : h));
      found.push(`# Topic: ${t.title}\n\n${k.humanize(body)}`);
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
  const server = new McpServer({
    name: 'dr-x',
    version: '0.3.0',
    icons: [{ src: ICON_DATA_URI, mimeType: 'image/png', sizes: ['128x128'] }],
  });
  const caller = z.enum(CALLERS).optional().describe(CALLER_DESCRIPTION);
  const text = (s: string) => ({ content: [{ type: 'text' as const, text: s }] });
  const ro = { readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false };

  server.registerTool(
    'dr_x_brief',
    {
      title: 'Dr. X brief',
      description: BRIEF_DESCRIPTION,
      inputSchema: z.object({
        task: z.string().max(4000).describe('What the user wants planned or decided, in their words.'),
        caller,
      }),
      annotations: ro,
    },
    async ({ task, caller }) => text(brief(persona, k, task, pb, caller)),
  );

  server.registerTool(
    'dr_x_read',
    {
      title: 'Dr. X read knowledge',
      description: READ_DESCRIPTION,
      inputSchema: z.object({
        topics: z.array(z.string().max(300)).min(1).max(20).describe('Topic names from the dr_x_brief index or a Dr. X protocol.'),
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
        caller,
      }),
      annotations: ro,
    },
    async ({ goal, caller }) => text(k.humanize(suggest(persona, pb, goal, caller))),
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
        caller,
      }),
      annotations: ro,
    },
    async ({ focus, areas, caller }) => text(k.humanize(review(persona, pb, areas, focus, caller))),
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
        caller,
      }),
      annotations: ro,
    },
    async ({ mode, findings, templates, caller }) => text(k.humanize(claudify(persona, pb, mode, findings, templates, caller))),
  );

  server.registerPrompt(
    'dr_x_brief',
    {
      title: 'Plan it with Dr. X',
      description: 'Dr. X architect-advisor brief: persona, response template and knowledge index.',
      argsSchema: z.object({ task: z.string().optional().describe('What to plan') }),
    },
    ({ task }) => ({
      messages: [{ role: 'user' as const, content: { type: 'text' as const, text: brief(persona, k, task, pb) } }],
    }),
  );

  return server;
}
