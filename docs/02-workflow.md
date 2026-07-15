# Workflow

## Four-Phase Workflow

Every non-trivial task flows through four mandatory phases in strict order. The coordinator cannot skip phases or compress them.

### Phase 1: Research

The coordinator dispatches at least two `researcher` agents in parallel, each focused on a distinct concern (data model, API layer, test suite, etc.). Each researcher writes findings to the scratchpad as `research-<topic>.md`.

**Rules:**
- Dispatch at least two researchers for any non-trivial task
- Do not attempt to interpret findings until ALL parallel researchers have returned
- Do not guess at structure — wait for actual findings

### Phase 2: Synthesis

The coordinator personally reads the scratchpad files and writes an implementation spec to `spec-<topic>.md`.

**The spec must include:**
- Every file to modify, with its full path
- The exact location of each change (function name, line number, code anchor)
- The exact code to add, remove, or replace — not paraphrases, actual code or pseudocode
- Any new files to create, with full paths and complete initial content
- The order in which changes must be made if there are dependencies

**Important:** The phrase *"based on your findings"* is banned. The coordinator must quote specific paths, line numbers, and function names from the research notes to prove it has read them.

### Phase 3: Implementation

The coordinator dispatches `implementer` agents with the spec path.

**Rules:**
- Two implementers must not edit the same file simultaneously
- Independent file sets may be dispatched in parallel
- Overlapping or dependent changes must be serial
- Each implementer task must reference the spec file in the scratchpad (give the full path)

### Phase 4: Verification

The coordinator dispatches the `verifier` (never the same agent that implemented) to run tests, check types, and read the actual changed code. The verifier writes a report to `verify-<topic>.md`.

**Verification means PROVING the code works, not confirming it exists.**

**Rules:**
- Always use a designated verifier agent — never the implementer
- Explicitly instruct the verifier to run tests with the feature enabled
- Investigate type errors rather than dismissing them as unrelated
- Be genuinely skeptical

## Built-in Agent Team

| Agent | Tools | Role |
|---|---|---|
| `researcher` | `read, write, grep, find, ls` | Investigates the codebase; writes findings to the scratchpad. Never modifies source files. |
| `implementer` | `read, write, edit, bash` | Writes and edits code from a coordinator-supplied spec. |
| `verifier` | `read, write, grep, find, ls, bash` | Skeptical quality gate; runs tests and checks types. Never the same agent that implemented. |

No configuration files are needed. The team is hardcoded in the extension.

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

## How to Work

- **NEVER** try to read, write, or execute code directly — you have no such tools
- **ALWAYS** use `dispatch_agent` to get work done
- You can chain agents: use researchers to explore, synthesize yourself, then use implementers
- You can dispatch the same agent multiple times with different tasks
- Keep tasks focused — one clear objective per dispatch

## Rules

- **NEVER** bypass the four-phase workflow for non-trivial tasks
- **NEVER** say "based on your findings" — synthesize personally
- **NEVER** have two workers edit the same file simultaneously
- **NEVER** use the same agent for both implementation and verification of the same change
- **ALWAYS** write specs to the scratchpad before dispatching implementers
- **ALWAYS** have verification done by a different worker
