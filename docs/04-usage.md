# Usage

## Basic Workflow

Once installed, the coordinator activates automatically on session start. Here's a typical workflow:

### Step 1: Dispatch Research

```
dispatch_agent(agent: "researcher", task: "Investigate the authentication flow in src/auth/")
dispatch_agent(agent: "researcher", task: "Analyze the database schema and migrations")
```

The coordinator waits for all researchers to return before proceeding.

### Step 2: Synthesis

The coordinator reads the scratchpad files and writes an implementation spec:

```
spec-<topic>.md
```

The spec includes every file to modify, exact change locations, and the exact code to add or replace.

### Step 3: Implementation

The coordinator dispatches implementers with the spec path:

```
dispatch_agent(agent: "implementer", task: "Implement the changes in spec-<topic>.md")
```

### Step 4: Verification

The coordinator dispatches the verifier (never the same agent that implemented):

```
dispatch_agent(agent: "verifier", task: "Verify the changes in spec-<topic>.md. Run tests and check types.")
```

The verifier writes a report to `verify-<topic>.md`.

## TUI Widget

The live `agent-team` widget is rendered in the pi TUI. It updates automatically as agents work:

- **Idle** — Agent is waiting to be dispatched
- **Running** — Agent is actively working (animated dots appear)
- **Done** — Agent completed successfully
- **Error** — Agent encountered an error

Click on the widget to see detailed agent information.

## Session Management

### Starting a New Session

When you start a new session, the coordinator:

1. Wipes previous session files and scratchpad
2. Re-initializes the agent team
3. Resets the TUI widget

### Session Continuity

Each agent accumulates conversation history across dispatches within a session. History is stored in `.pi/agent-sessions/<name>.json`. This means:

- The coordinator can dispatch the same agent multiple times with different tasks
- Agents remember previous context from earlier dispatches
- History is preserved until the session ends or a new session starts

## Example: Adding a New API Endpoint

Here's a complete example of adding a new API endpoint:

### Phase 1: Research

```
dispatch_agent(agent: "researcher", task: "Investigate the existing API routes in src/routes/")
dispatch_agent(agent: "researcher", task: "Analyze the data models in src/models/")
```

### Phase 2: Synthesis

The coordinator reads the research findings and writes `spec-new-endpoint.md`:

```markdown
# Implementation Spec: New API Endpoint

## Files to Modify
- src/routes/api.ts — Add new route handler
- src/models/user.ts — Add new field

## Changes
1. In src/routes/api.ts, add:
   ```typescript
   app.get('/api/users/:id', getUserById);
   ```

2. In src/models/user.ts, add:
   ```typescript
   export interface User {
     id: string;
     name: string;
     email: string;
     createdAt: Date;
   }
   ```
```

### Phase 3: Implementation

```
dispatch_agent(agent: "implementer", task: "Implement the changes in spec-new-endpoint.md")
```

### Phase 4: Verification

```
dispatch_agent(agent: "verifier", task: "Verify the changes in spec-new-endpoint.md. Run tests and check types.")
```

## Tips

- **Keep tasks focused** — one clear objective per dispatch
- **Use parallel research** — dispatch multiple researchers for complex tasks
- **Reference scratchpad files** — always give full paths when referencing scratchpad files
- **Be specific in specs** — include exact code, file paths, and line numbers
- **Verify with a different agent** — never have the implementer verify their own work

## Troubleshooting

If the coordinator doesn't activate automatically:

1. Check that the extension is installed: `pi -e npm:pi-coordinator`
2. Verify the extension is listed: `pi -e npm:pi-coordinator -p "list tools"`
3. Check for errors in the pi output log
4. Ensure `pi` is installed and on `PATH`

For more help, see [Troubleshooting](./05-troubleshooting.md).
