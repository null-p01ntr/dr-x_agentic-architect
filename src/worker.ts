// Cloudflare Worker entry: public, no auth, POST /mcp only. Content is inlined at build time.
// Not part of the tsc build (it imports a generated file); wrangler bundles it with esbuild.
import { persona, knowledge, playbooks } from './content.generated.js';
import { createFetchApp } from './fetch-app.js';
import { knowledgeFromFiles } from './knowledge.js';
import { playbooksFromFiles } from './playbooks.js';

const app = createFetchApp({
  persona,
  knowledge: knowledgeFromFiles(knowledge),
  playbooks: playbooksFromFiles(playbooks),
});

export default { fetch: (req: Request) => app.fetch(req) };
