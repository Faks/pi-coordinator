# pi-coordinator

A [pi](https://github.com/earendil-works/pi-coding-agent) extension that transforms the primary agent into a pure dispatcher/orchestrator. The coordinator is locked to one tool (`dispatch_agent`) and delegates all real work to a built-in team of three specialist subagents.

> **Credit:** Concept originally by [Mario Zechner](https://github.com/mariozechner). This is a complete rewrite — architecture, code, and documentation have been rebuilt from scratch.

> **Security:** pi packages run with full system access. Review the [source](https://github.com/Faks/pi-coordinator) before installing.

---

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [The Four-Phase Workflow](#the-four-phase-workflow)
- [Built-in Agent Team](#built-in-agent-team)
- [The `dispatch_agent` Tool](#the-dispatch_agent-tool)
- [Scratchpad](#scratchpad)
- [TUI Widget](#tui-widget)
- [tmux Integration](#tmux-integration)
- [Configuration](#configuration)
- [Testing](#testing)
- [Architecture](#architecture)
- [License](#license)

---

## Installation

### Global Installation

```bash
pi install npm:pi-coordinator
```

### Project-Local Installation

```bash
pi install -l npm:pi-coordinator
```

### Ephemeral Installation

```bash
pi -e npm:pi-coordinator
```

### From Source

```bash
# Global
pi install git:github.com/Faks/pi-coordinator

# Project-local
pi install -l git:github.com/Faks/pi-coordinator

# Ephemeral
pi -e git:github.com/Faks/pi-coordinator
```

No build step is required. pi compiles TypeScript automatically at install time.

---

## Quick Start

Once installed, the coordinator activates automatically on session start:

1. The extension wipes previous session files and scratchpad
2. The coordinator's system prompt is overridden to enforce the four-phase workflow
3. The coordinator's toolset is locked to `dispatch_agent` only
4. A live TUI widget appears showing agent status
5. If `$TMUX` is set, a tmux log pane opens automatically

Now you can begin dispatching tasks to the agent team.

---

## The Four-Phase Workflow

Every non-trivial task flows through four mandatory phases in strict order:

### Phase 1: Research

The coordinator dispatches at least two `researcher` agents in parallel, each focused on a distinct concern (data model, API layer, test suite, etc.). Each researcher writes findings to the scratchpad as `research-<topic>.md`.

The coordinator waits for all researchers to return before proceeding.

### Phase 2: Synthesis

The coordinator personally reads the scratchpad files and writes an implementation spec to `spec-<topic>.md`. The spec must include:

- Every file to modify, with its full path
- The exact location of each change (function name, line number, code anchor)
- The exact code to add, remove, or replace
- Any new files to create, with full paths and initial content
- The order in which changes must be made if there are dependencies

**Important:** The phrase *"based on your findings"* is banned. The coordinator must quote specific paths, line numbers, and function names from the research notes to prove it has read them.

### Phase 3: Implementation

The coordinator dispatches `implementer` agents with the spec path. Rules:

- Two implementers must not edit the same file simultaneously
- Independent file sets may be dispatched in parallel
- Overlapping or dependent changes must be serial

### Phase 4: Verification

The coordinator dispatches the `verifier` (never the same agent that implemented) to run tests, check types, and read the actual changed code. The verifier writes a report to `verify-<topic>.md`.

Verification means **proving** the code works, not confirming it exists.

---

## Built-in Agent Team

| Agent | Tools | Role |
|---|---|---|
| `researcher` | `read, write, grep, find, ls` | Investigates the codebase; writes findings to the scratchpad. Never modifies source files. |
| `implementer` | `read, write, edit, bash` | Writes and edits code from a coordinator-supplied spec. |
| `verifier` | `read, write, grep, find, ls, bash` | Skeptical quality gate; runs tests and checks types. Never the same agent that implemented. |

No configuration files are needed. The team is hardcoded in the extension.

---

## The `dispatch_agent` Tool

The coordinator's primary tool. Use it to delegate work to the agent team.

### Parameters

| Parameter | Type | Description |
|---|---|---|
| `agent` | string | Agent name, case-insensitive (e.g. `"researcher"`, `"implementer"`, `"verifier"`) |
| `task` | string | Full task description for the agent to execute |

### Example

```
dispatch_agent(agent: "researcher", task: "Investigate the authentication flow in src/auth/")
```

### Behavior

- Each dispatch spawns a `pi` subprocess with restricted tools and a persistent session file
- On Windows, the binary is invoked as `pi.cmd`
- Output longer than 8,000 characters is truncated
- The coordinator is notified via TUI on completion or error
- Agent session history is preserved across dispatches within a session

---

## Scratchpad

The scratchpad is a shared working directory at `.pi/scratchpad/` relative to the working directory. It is wiped and recreated at the start of each session.

### Naming Conventions

| Filename pattern | Purpose |
|---|---|
| `research-<topic>.md` | Researcher findings |
| `spec-<topic>.md` | Coordinator-written implementation specs |
| `verify-<topic>.md` | Verifier reports |
| `notes-<anything>.md` | General session notes |

All agents can read and write to the scratchpad freely without permission prompts.

---

## TUI Widget

A live `agent-team` widget is rendered in the pi TUI. For each agent it shows:

- **Name** — display name of the agent
- **Status icon** — `○` idle, `●` running, `✓` done, `✗` error
- **Elapsed time** — seconds since the agent started working
- **Animated dots** — visual indicator when the agent is running

---

## tmux Integration

If the `$TMUX` environment variable is set, the extension automatically:

1. Opens a new vertical split pane
2. Sets the pane size to 33% of the window
3. Tails a live log of agent activity (tool calls, completions, errors)

The log file is created in the system temp directory with a timestamped name (e.g., `pi-agents-1719000000.log`).

---

## Configuration

### Default Model

If no model is configured, agents fall back to:

```
openrouter/google/gemini-3-flash-preview
```

To use a different model, set it in your pi configuration before starting the coordinator.

### Agent Tools

Each agent has a fixed toolset defined in the extension:

| Agent | Tools |
|---|---|
| researcher | `read, write, grep, find, ls` |
| implementer | `read, write, edit, bash` |
| verifier | `read, write, grep, find, ls, bash` |

These cannot be changed without modifying the source code.

---

## Testing

### Unit Tests

Fast unit tests with full mocking. Run with:

```bash
npm test
```

### Integration Tests

Integration tests that validate real subprocess construction, file system operations, tmux log file creation, and error handling. These are opt-in via environment variable:

```bash
npm run test:integration
```

### All Tests

Run both suites together:

```bash
npm run test:all
```

**Note:** Integration tests do NOT require a running tmux session or actual `pi` binary — they validate subprocess argument construction, JSON parsing, and file system behavior using mocked spawns.

---

## Architecture

The extension follows the `pi-llama-cpp` architectural pattern with strict separation of concerns:

```
src/
├── constants.ts          # All magic numbers, strings, and defaults
├── enums/                # Type-safe enums (AgentRole, AgentStatus)
├── index.ts              # Thin entry point — wires managers together
├── interfaces/           # TypeScript interfaces (AgentDef, AgentState, etc.)
├── managers/             # Business logic
│   ├── agent-manager.ts       # Agent team lifecycle
│   ├── dispatcher-manager.ts  # Subprocess spawning and event handling
│   └── widget-manager.ts      # TUI widget rendering and animation
├── prompts/              # System prompt templates
│   └── coordinator.ts       # Coordinator workflow prompt
└── utils/                # Shared utilities
    ├── helpers.ts             # Display formatting, truncation
    └── tmux-logger.ts         # tmux pane management
```

### Design Principles

- **Thin entry point** — `index.ts` wires managers together, no business logic
- **Single responsibility** — each manager handles one domain
- **Dependency injection** — `DispatcherManager` accepts a `spawn` factory for testability
- **No magic numbers** — all constants live in `constants.ts`
- **Zero tech debt** — strict TypeScript, comprehensive test coverage

---

## License

MIT
