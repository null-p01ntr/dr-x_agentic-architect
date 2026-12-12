# Tuning "plan it with dr x" (phase 4: do this after deployment)

Whether Claude calls the tool is decided by the client model reading the tool *description* (and your profile
text). The server cannot force it. Tune in small steps and re-test after each change.

## Where the knobs are
| Knob | File | Effect |
|---|---|---|
| `BRIEF_DESCRIPTION` | `src/mcp.ts` | Main trigger text for `dr_x_brief`. Contains the trigger phrases and "call BEFORE answering". |
| `READ_DESCRIPTION` | `src/mcp.ts` | When/how to call `dr_x_read`. |
| Persona + template | `persona/persona.md` | What the model does *after* the call (no restart needed for the model, but the server must be restarted to reload). |
| Profile preference | claude.ai Settings > Profile | Account-wide nudge; applies to chat, phone and (via account) elsewhere. |

After editing `src/mcp.ts`: `npm run build`, `sudo systemctl restart dr-x`. In claude.ai, start a **new chat**
(tool lists are cached per conversation). In Claude Code, restart the session or `/mcp` reconnect.

## Test matrix (run in claude.ai web, phone, and Claude Code)
Use a fresh chat/session each time, with the Dr. X connector enabled.
1. "plan it with dr x: <small project>"  -> must call `dr_x_brief`.
2. "dr. x, how should I structure agent memory?" -> must call `dr_x_brief`.
3. "Ask the architect advisor about retries for my agent" -> must call `dr_x_brief`.
4. "How should I architect a multi-agent pipeline?" (no trigger phrase) -> should call it (planning question).
5. "What's 2+2?" or a non-planning coding question -> must NOT call it.
6. With a populated KB: answer cites topic ids, follows the five-section template, and calls `dr_x_read`.
7. Chat with no code: Claude first asks you to describe the project.
Record pass/fail per surface. Fix the worst failure first.

## Adjustment ladder (stop at the first step that works)
1. **Confirm connection**: connector enabled in the chat (+ menu); `claude mcp list` shows it in Claude Code.
2. **Front-load the trigger** in `BRIEF_DESCRIPTION`: first sentence should say "Call this first for ... dr x ...".
   Keep it under ~600 characters; long descriptions get skimmed.
3. **Mirror your exact phrasing**: add the literal phrases you actually type ("plan it with dr x").
4. **Negative boundaries** if it over-triggers: add "Do not call for unrelated coding or chit-chat."
5. **Imperative wording**: "MUST call before answering" works better than "can be used to".
6. **Profile text** (below) for chat/phone.
7. **Claude Code only**: a one-line `CLAUDE.md` rule ("When I say 'dr x', call the dr_x_brief tool first") in
   `~/.claude/CLAUDE.md`. This edits your global settings, so do it yourself deliberately.
8. Last resort: shorten the tool name or rename it (e.g. `dr_x`), since tool names are also signal.

Keep a changelog line per attempt (date, change, results by surface) in this file.

## Profile preference text (paste into claude.ai Settings > Profile > personal preferences)
> When I say "dr x", "dr. x", "architect advisor" or "plan it with dr x", or ask for planning or architecture help for an agentic-AI system, first call the Dr. X connector's dr_x_brief tool, then answer using its response template and only my recorded decisions. If nothing relevant is recorded, say so; never invent my preferences.

(Shorter variant: `For planning/architecture questions or when I say "dr x", always call the Dr. X tool dr_x_brief first and follow its template.`)

## Known unknowns to check live
- Whether the phone app lists the connector's tools immediately after you add it on web (re-open the app if not).
- Whether Claude Code exposes the connector under a prefixed name; ask it "what dr x tools do you have?" to see.
- Whether Opus follows the template when `persona.md` is long; keep it short and imperative.

## Changelog
- 2026-12-12: `BRIEF_DESCRIPTION` rewritten as a plain contract for current models (no "CALL THIS FIRST"/caps, added
  "once per task" and a not-for line; trigger phrases kept). Persona states rules instead of "You are Dr. X". Not yet
  re-tested on any surface: run the test matrix after deployment.
