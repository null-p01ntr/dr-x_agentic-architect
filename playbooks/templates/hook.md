Path: the `hooks` key of `.claude/settings.json`. A hook runs a shell command with the user's rights on every matching tool call. Treat it as code.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "<exact command verified in this project>" }]
      }
    ]
  }
}
```

Rules:
- Create a hook only for a command that already exists in the project and was run successfully.
- Show the user the exact command and event, and get approval for each hook separately.
- Run the command once by hand to verify it before saving. Keep it fast.
- No secrets in the command. No network calls to services the user did not approve.
- Existing `hooks` key: merge, keep existing entries, show the diff.
