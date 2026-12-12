import { loadConfig } from './config.js';
import { loadKnowledge } from './knowledge.js';
import { loadPersona } from './mcp.js';
import { loadPlaybooks } from './playbooks.js';
import { createApp } from './http.js';

let cfg;
try {
  cfg = loadConfig();
} catch (e) {
  console.error(`dr-x: ${(e as Error).message}`);
  process.exit(1);
}

const persona = loadPersona(cfg.personaFile);
const knowledge = loadKnowledge(cfg.knowledgeDir);
const playbooks = loadPlaybooks(cfg.playbooksDir);
const app = createApp(cfg, persona, knowledge, playbooks);

app.server.listen(cfg.port, cfg.bind, () => {
  // Never log the token or the full MCP URL.
  const pbCount = [playbooks.suggest, playbooks.review, playbooks.claudify].filter(Boolean).length;
  console.log(
    `dr-x listening on ${cfg.bind}:${cfg.port} (${knowledge.topics.length} knowledge topics, ` +
      `${pbCount}/3 playbooks, ${playbooks.templates.topics.length} templates loaded)`,
  );
});

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => void app.close().finally(() => process.exit(0)));
}
