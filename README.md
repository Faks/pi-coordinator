# pi-coordinator

A [pi](https://github.com/earendil-works/pi-coding-agent) extension that transforms the primary agent into a pure dispatcher/orchestrator. The coordinator is locked to one tool (`dispatch_agent`) and delegates all real work to a built-in team of three specialist subagents.

> **Credit:** Original concept from [skidvis/pi-coordinator](https://github.com/skidvis/pi-coordinator). This is a complete rewrite — architecture, code, and documentation have been rebuilt from scratch.

> **Security:** pi packages run with full system access. Review the [source](https://github.com/Faks/pi-coordinator) before installing.

## Features

- **Four-phase workflow** — Research → Synthesis → Implementation → Verification
- **Specialist agent team** — researcher, implementer, verifier with dedicated toolsets
- **Auto-activation** — locks toolset on session start
- **Live TUI widget** — real-time agent status with animated dots
- **tmux integration** — automatic log pane for agent activity
- **Scratchpad** — shared working memory for research, specs, and verification
- **Zero config** — works out of the box with sensible defaults

## Status Indicators

| Icon | Status  | Description                           |
| ---- | ------- | ------------------------------------- |
| ○    | Idle    | Agent is waiting to be dispatched     |
| ●    | Running | Agent is actively working             |
| ✓    | Done    | Agent completed successfully          |
| ✗    | Error   | Agent encountered an error            |

## Installation

Install via npm:

```bash
pi install npm:pi-coordinator
```

Or from source:

```bash
pi install git:github.com/Faks/pi-coordinator
```

No build step is required. pi compiles TypeScript automatically at install time.

## Quick Start

Once installed, the coordinator activates automatically:

1. Session files and scratchpad are wiped
2. The coordinator's system prompt enforces the four-phase workflow
3. The toolset is locked to `dispatch_agent` only
4. A live TUI widget appears showing agent status

```
dispatch_agent(agent: "researcher", task: "Investigate the authentication flow in src/auth/")
```

## Documentation

| Document | Description |
|----------|-------------|
| [Getting Started](./docs/01-getting-started.md) | Installation, prerequisites, and quick start |
| [Workflow](./docs/02-workflow.md) | Four-phase workflow, agent team, and `dispatch_agent` tool |
| [Configuration](./docs/03-configuration.md) | Model selection, scratchpad, and tmux integration |
| [Usage](./docs/04-usage.md) | Commands, widget, session management, and examples |
| [Troubleshooting](./docs/05-troubleshooting.md) | Common issues, debugging, and getting help |

## Testing

```bash
npm test              # Unit tests
npm run test:integration   # Integration tests (opt-in)
npm run test:all          # All tests
```

## Dependencies

| Peer dependency                   | Purpose             |
| --------------------------------- | ------------------- |
| `@earendil-works/pi-coding-agent` | Pi Coding Agent SDK |
| `@earendil-works/pi-tui`          | Pi TUI SDK          |
| `typebox`                         | TypeBox for tool schemas |

## License

MIT
