import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import type { Knowledge } from './knowledge.js';
import { validTopicList } from './knowledge.js';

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

export function buildServer(persona: string, k: Knowledge): McpServer {
  const server = new McpServer({ name: 'dr-x', version: '0.1.0' });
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
