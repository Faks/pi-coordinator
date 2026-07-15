# Getting Started

## Installation

This extension is a Pi Coding Agent extension. Install it with:

```bash
pi install npm:pi-coordinator
```

Or directly from GitHub:

```bash
pi install https://github.com/Faks/pi-coordinator
```

## Prerequisites

- A running [pi coding agent](https://github.com/earendil-works/pi-coding-agent) installed and on `PATH`

## Quick Start

1. Install the extension (see above)
2. Open Pi and start a new session
3. The coordinator activates automatically — your toolset is locked to `dispatch_agent` only
4. Dispatch tasks to the agent team:

```
dispatch_agent(agent: "researcher", task: "Investigate the authentication flow in src/auth/")
```

That's it — the coordinator handles the rest through the four-phase workflow.

## What Happens on Session Start

When the coordinator activates, the extension:

1. Wipes agent session files and the scratchpad from any previous session
2. Overrides the coordinator's system prompt to enforce the four-phase workflow
3. Locks the coordinator's toolset to `dispatch_agent` only
4. Registers a live TUI widget showing agent status
5. Opens a tmux log pane (if `$TMUX` is set)

## Status Indicators

The TUI widget shows the following status icons for each agent:

| Icon | Status  | Description                           |
| ---- | ------- | ------------------------------------- |
| ○    | Idle    | Agent is waiting to be dispatched     |
| ●    | Running | Agent is actively working             |
| ✓    | Done    | Agent completed successfully          |
| ✗    | Error   | Agent encountered an error            |

Animated dots appear next to running agents to indicate activity.

## Session Files

Each agent accumulates conversation history across dispatches within a session. History is stored in `.pi/agent-sessions/<name>.json`:

| File | Purpose |
|------|---------|
| `researcher.json` | Researcher conversation history |
| `implementer.json` | Implementer conversation history |
| `verifier.json` | Verifier conversation history |

Session files are wiped at the start of each new coordinator session.
