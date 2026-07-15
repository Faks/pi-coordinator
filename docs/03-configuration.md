# Configuration

## Default Model

If no model is configured, agents fall back to:

```
openrouter/google/gemini-3-flash-preview
```

To use a different model, set it in your pi configuration before starting the coordinator.

### Per-Project Configuration

Set the model in `.pi/settings.json` in your project root:

```json
{
  "model": "openrouter/google/gemini-3-flash-preview"
}
```

### Global Configuration

Set the model in `~/.pi/agent/settings.json`:

```json
{
  "model": "openrouter/google/gemini-3-flash-preview"
}
```

## Agent Tools

Each agent has a fixed toolset defined in the extension:

| Agent | Tools |
|---|---|
| researcher | `read, write, grep, find, ls` |
| implementer | `read, write, edit, bash` |
| verifier | `read, write, grep, find, ls, bash` |

These cannot be changed without modifying the source code.

## Scratchpad Directory

The scratchpad is located at `.pi/scratchpad/` relative to the working directory. It is wiped and recreated at the start of each session.

### Scratchpad README

A `README.md` is automatically created inside the scratchpad with naming conventions:

```
# Coordinator Scratchpad

Shared working memory for this session. Workers may read and write freely.
No permission prompts apply inside this directory.

## Naming Conventions
- research-<topic>.md  — findings from researcher agents
- spec-<topic>.md      — implementation specs produced by the coordinator
- verify-<topic>.md    — verification reports from verifier agents
- notes-<anything>.md  — any other persistent notes

Files are wiped at the start of each new session.
```

## Agent Session Files

Agent session files are stored in `.pi/agent-sessions/` relative to the working directory:

| File | Purpose |
|------|---------|
| `researcher.json` | Researcher conversation history |
| `implementer.json` | Implementer conversation history |
| `verifier.json` | Verifier conversation history |

Session files are wiped at the start of each new coordinator session.

## tmux Integration

If the `$TMUX` environment variable is set, the extension automatically:

1. Opens a new vertical split pane
2. Sets the pane size to 33% of the window
3. Tails a live log of agent activity (tool calls, completions, errors)

The log file is created in the system temp directory with a timestamped name (e.g., `pi-agents-1719000000.log`).

### Custom Pane Size

To change the tmux pane size, modify the `TMUX_PANE_SIZE` constant in `src/constants.ts`:

```typescript
export const TMUX_PANE_SIZE = "50%"; // Default is "33%"
```

## TUI Widget

The `agent-team` widget is rendered in the pi TUI. It shows:

- **Name** — display name of the agent
- **Status icon** — `○` idle, `●` running, `✓` done, `✗` error
- **Elapsed time** — seconds since the agent started working
- **Animated dots** — visual indicator when the agent is running

### Widget Layout

The widget uses a single-column layout by default. To change the number of columns, modify the `WIDGET_COLUMNS` constant in `src/constants.ts`:

```typescript
export const WIDGET_COLUMNS = 1; // Default is 1
```

## Windows Support

On Windows, the `pi` binary is invoked as `pi.cmd`. No additional configuration is needed.
