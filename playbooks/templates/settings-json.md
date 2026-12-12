Path: `.claude/settings.json` (committed, team-shared). Personal overrides go in `.claude/settings.local.json`, which must be in `.gitignore`.

```json
{
  "permissions": {
    "allow": ["Bash(<exact command verified in this project>)"],
    "deny": []
  }
}
```

Rules:
- Allow only commands that were run and work in this project. Keep write and destructive actions out of `allow`.
- No secrets, tokens or personal paths.
- Existing file: merge into it, keep every existing entry, show the diff before applying.
- Hooks: see template `hook`.
