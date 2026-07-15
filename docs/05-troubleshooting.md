# Troubleshooting

## Common Issues

### Coordinator Doesn't Activate

**Symptom:** The coordinator doesn't activate on session start. The toolset is not locked to `dispatch_agent`.

**Solutions:**
1. Check that the extension is installed: `pi -e npm:pi-coordinator`
2. Verify the extension is listed: `pi -e npm:pi-coordinator -p "list tools"`
3. Check for errors in the pi output log
4. Ensure `pi` is installed and on `PATH`

### Agent Dispatch Fails

**Symptom:** `dispatch_agent` returns an error instead of dispatching.

**Solutions:**
1. Check that the agent name is valid: `"researcher"`, `"implementer"`, or `"verifier"` (case-insensitive)
2. Verify the agent is not already running — only one agent can run at a time
3. Check that `pi` is installed and accessible
4. Check the tmux log file (if `$TMUX` is set) for subprocess errors

### Output Truncated

**Symptom:** Agent output is cut off at 8,000 characters.

**Solution:** This is expected behavior. The coordinator truncates output at 8,000 characters to manage context. If you need the full output:

1. Check the scratchpad file written by the agent
2. Check the tmux log file (if `$TMUX` is set)
3. Run the agent again with a more focused task

### Session Files Not Persisting

**Symptom:** Agent conversation history is lost between dispatches.

**Solution:** This is expected — session files are wiped at the start of each new session. If you want to preserve history:

1. Copy the session files from `.pi/agent-sessions/` before starting a new session
2. Or use the scratchpad to store important context between sessions

### tmux Pane Not Opening

**Symptom:** No tmux pane opens on session start.

**Solution:** The extension only opens a tmux pane if the `$TMUX` environment variable is set. To fix:

1. Start your terminal inside tmux
2. Or set the variable manually: `export TMUX=$(tmux show-env | grep TMUX | cut -d= -f2)`

### Model Not Set

**Symptom:** Agents use the default model instead of your configured model.

**Solution:** Set the model in your pi configuration before starting the coordinator:

```json
{
  "model": "openrouter/google/gemini-3-flash-preview"
}
```

## Debugging

### Enable Verbose Logging

To see detailed subprocess output, run pi with the `--verbose` flag:

```bash
pi -e npm:pi-coordinator --verbose
```

### Check Scratchpad

The scratchpad contains all research findings, specs, and verification reports. To inspect it:

```bash
ls -la .pi/scratchpad/
cat .pi/scratchpad/research-*.md
cat .pi/scratchpad/spec-*.md
cat .pi/scratchpad/verify-*.md
```

### Check Session Files

Agent conversation history is stored in session files. To inspect them:

```bash
ls -la .pi/agent-sessions/
cat .pi/agent-sessions/researcher.json
cat .pi/agent-sessions/implementer.json
cat .pi/agent-sessions/verifier.json
```

### Check tmux Log

If `$TMUX` is set, the tmux log file is created in the system temp directory:

```bash
ls -la /tmp/pi-agents-*.log
cat /tmp/pi-agents-*.log
```

## Getting Help

- **GitHub Issues:** [https://github.com/Faks/pi-coordinator/issues](https://github.com/Faks/pi-coordinator/issues)
- **Documentation:** See [docs/README.md](./README.md) for the full documentation
- **Source Code:** [https://github.com/Faks/pi-coordinator](https://github.com/Faks/pi-coordinator)

## Known Limitations

- **Single-column widget:** The TUI widget uses a single-column layout by default. Multi-column layout is not yet supported.
- **No config files:** The agent team and toolsets are hardcoded. To customize, you must modify the source code.
- **Output truncation:** Agent output is truncated at 8,000 characters. For full output, check the scratchpad or tmux log.
- **Session reset:** Session files and scratchpad are wiped at the start of each new session. Use the scratchpad for cross-session persistence.
