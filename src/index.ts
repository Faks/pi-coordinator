/**
 * Coordinator — Dispatcher-only orchestrator with grid dashboard.
 *
 * The primary agent has NO codebase tools. It delegates all work
 * to 3 specialist subagents via the `dispatch_agent` tool.
 *
 * Four-phase workflow: Research → Synthesis → Implementation → Verification
 * Shared scratchpad at .pi/scratchpad/ for cross-agent knowledge sharing.
 *
 * Usage: pi -e src/index.ts
 *
 * Architecture pattern: pi-llama-cpp
 * - Thin entry point that wires together managers
 * - Single responsibility: each manager handles one domain
 * - Dependency injection via constructors
 * - All constants in constants.ts, no magic numbers
 */

"use strict";

import type { ExtensionAPI, AgentToolResult } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { Text } from "@earendil-works/pi-tui";
import {
  readdirSync,
  existsSync,
  mkdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

// ── Managers ─────────────────────────────────────────────────────────────

import { AgentManager } from "./managers/agent-manager.js";
import { DispatcherManager } from "./managers/dispatcher-manager.js";
import { WidgetManager } from "./managers/widget-manager.js";
import { ModelConfigManager } from "./managers/model-config-manager.js";

// ── Models ───────────────────────────────────────────────────────────────
// (DispatchResultModel not needed — results are built inline)

// ── Utilities ────────────────────────────────────────────────────────────

import { TmuxLogger } from "./utils/tmux-logger.js";
import {
  displayName,
  formatExpandedOutput,
  formatOutput,
} from "./utils/helpers.js";

// ── Interfaces ───────────────────────────────────────────────────────────

import type { DispatchParams } from "./interfaces/agent.js";

// ── Prompts ──────────────────────────────────────────────────────────────

import { coordinatorSystemPrompt } from "./prompts/coordinator.js";

// ── Constants ────────────────────────────────────────────────────────────

import {
  NOTIFY_INFO,
  SCRATCHPAD_DIR,
  SCRATCHPAD_README,
  SESSION_DIR,
  TOOL_NAME,
  WIDGET_NAME,
  AGENT_MODELS_FILE,
  AGENT_PROMPTS_FILE,
} from "./constants.js";
import type { AgentRole } from "./enums/agent-role.js";

/**
 * Coordinator — main class that wires all managers together
 * and registers the dispatch_agent tool with Pi.
 */
class Coordinator {
  private agentManager = new AgentManager();
  private widgetManager = new WidgetManager(() => this.agentManager.states);
  private tmuxLogger: TmuxLogger | null = null;
  private dispatcher: DispatcherManager | null = null;
  private modelConfigManager: ModelConfigManager | null = null;
  private sessionDir = "";
  private scratchpadDir = "";

  /**
   * Builds the system prompt injected before each agent run.
   */
  private buildSystemPrompt(): string {
    const catalog = this.agentManager.getCatalogString();
    const members = this.agentManager.getMemberNames().join(", ");
    return coordinatorSystemPrompt(this.scratchpadDir, members, catalog);
  }

  /**
   * Initializes the TUI widget and starts the animation loop.
   */
  private initWidget(ctx: {
    ui: { setWidget(name: string, factory: unknown): void };
  }): void {
    ctx.ui.setWidget(WIDGET_NAME, this.widgetManager.createFactory());
  }

  /**
   * Updates the widget — tick animation frame and request re-render.
   */
  private updateWidget(): void {
    this.widgetManager.tick();
    this.widgetManager.invalidate();
  }

  /**
   * Wipes old session files and scratchpad on session start.
   */
  private initSessionFiles(ctx: { cwd: string }): void {
    // Wipe old agent session files
    const sessDir = join(ctx.cwd, SESSION_DIR);
    if (existsSync(sessDir)) {
      for (const f of readdirSync(sessDir)) {
        if (f.endsWith(".json")) {
          try {
            unlinkSync(join(sessDir, f));
          } catch {
            /* ignore */
          }
        }
      }
    }

    // Wipe scratchpad
    this.scratchpadDir = join(ctx.cwd, SCRATCHPAD_DIR);
    if (existsSync(this.scratchpadDir)) {
      for (const f of readdirSync(this.scratchpadDir)) {
        try {
          unlinkSync(join(this.scratchpadDir, f));
        } catch {
          /* ignore */
        }
      }
    } else {
      mkdirSync(this.scratchpadDir, { recursive: true });
    }
    writeFileSync(join(this.scratchpadDir, "README.md"), SCRATCHPAD_README);
  }

  /**
   * Executes the dispatch_agent tool.
   */
  private async executeDispatch(
    params: DispatchParams,
    onUpdate:
      | ((update: {
          content: { type: "text"; text: string }[];
          details: Record<string, unknown>;
        }) => void)
      | undefined,
    _ctx: {
      model?: { provider: string; id: string };
      ui: { notify(msg: string, type?: string): void };
    },
  ): Promise<AgentToolResult<Record<string, unknown>>> {
    const { agent, task } = params;
    const state = this.agentManager.getAgent(agent);

    if (!state) {
      const available = this.agentManager.getMemberNames().join(", ");
      return {
        content: [
          { type: "text" as const, text: `Agent "${agent}" not found. Available: ${available}` },
        ],
        details: { agent, task, status: "error", elapsed: 0, exitCode: 1, fullOutput: "" },
      };
    }

    if (state.status === "running") {
      return {
        content: [
          { type: "text" as const, text: `Agent "${displayName(state.def.name)}" is already running. Wait for it to finish.` },
        ],
        details: { agent, task, status: "error", elapsed: 0, exitCode: 1, fullOutput: "" },
      };
    }

    if (!this.dispatcher) {
      return { content: [{ type: "text" as const, text: "Dispatcher not initialized." }], details: { agent, task, status: "error", elapsed: 0, exitCode: 1, fullOutput: "" } };
    }

    try {
      if (onUpdate) {
        onUpdate({
          content: [{ type: "text" as const, text: `Dispatching to ${agent}...` }],
          details: { agent, task, status: "dispatching" },
        });
      }

      const result = await this.dispatcher.dispatch(state, task);
      const formatted = formatOutput(result.output);
      const status = result.exitCode === 0 ? "done" : "error";

      return {
        content: [{ type: "text" as const, text: `${result.output}\n\n${formatted}` }],
        details: {
          agent,
          task,
          status,
          elapsed: result.elapsed,
          exitCode: result.exitCode,
          fullOutput: result.output,
        },
      };
    } catch (err: unknown) {
      const msg = (err as Error)?.message || String(err);
      return {
        content: [{ type: "text" as const, text: `Error dispatching to ${agent}: ${msg}` }],
        details: { agent, task, status: "error", elapsed: 0, exitCode: 1, fullOutput: "" },
      };
    }
  }

  /**
   * Renders the dispatch_agent tool call.
   */
  private renderCall(
    args: Record<string, unknown>,
    theme: { fg(c: string, t: string): string; bold(t: string): string },
  ): Text {
    const agentName = (args.agent as string) || "?";
    const task = (args.task as string) || "";
    return new Text(
      theme.fg("toolTitle", theme.bold("dispatch_agent ")) +
        theme.fg("accent", agentName) +
        theme.fg("dim", " — ") +
        theme.fg("muted", task),
      0,
      0,
    );
  }

  /**
   * Renders the dispatch_agent tool result.
   */
  private renderResult(
    result: { content: { type: string; text: string }[]; details?: Record<string, unknown> },
    options: { isPartial?: boolean; expanded?: boolean },
    theme: { fg(c: string, t: string): string },
  ): Text {
    const details = result.details;
    if (!details) {
      const text = result.content[0];
      return new Text(
        text?.type === "text" ? (text.text as string) : "",
        0,
        0,
      );
    }

    if (options.isPartial || (details.status as string) === "dispatching") {
      return new Text(
        theme.fg("accent", `● ${(details.agent as string) || "?"}`) +
          theme.fg("dim", " working..."),
        0,
        0,
      );
    }

    const icon = (details.status as string) === "done" ? "✓" : "✗";
    const color = (details.status as string) === "done" ? "success" : "error";
    const elapsed =
      typeof (details.elapsed as number) === "number"
        ? Math.round((details.elapsed as number) / 1000)
        : 0;
    const header =
      theme.fg(color, `${icon} ${(details.agent as string)}`) +
      theme.fg("dim", ` ${elapsed}s`);

    if (options.expanded && details.fullOutput) {
      const output = formatExpandedOutput(details.fullOutput as string);
      return new Text(header + "\n" + theme.fg("muted", output), 0, 0);
    }

    return new Text(header, 0, 0);
  }

  /**
   * Registers all tools and events with Pi.
   */
  register(pi: ExtensionAPI): void {
    // System prompt injection
    pi.on("before_agent_start", async (_event, _ctx) => {
      return { systemPrompt: this.buildSystemPrompt() };
    });

    // Session initialization
    pi.on("session_start", async (_event, ctx) => {
      this.sessionDir = join(ctx.cwd, SESSION_DIR);
      this.initSessionFiles(ctx);
      this.agentManager.initialize({ sessionDir: this.sessionDir });
      this.modelConfigManager = new ModelConfigManager({ cwd: ctx.cwd });
      this.tmuxLogger = new TmuxLogger(ctx.cwd);
      this.dispatcher = new DispatcherManager(
        { sessionDir: this.sessionDir, ctx, updateWidget: () => this.updateWidget() },
        this.tmuxLogger,
        this.modelConfigManager,
      );
      // Guard: UI methods may not exist in headless/-p mode
      if (ctx.hasUI) {
        this.initWidget(ctx);
        ctx.ui.setStatus(
          WIDGET_NAME,
          `Coordinator (${this.agentManager.size} agents)`,
        );
        const members = this.agentManager.getMemberNames().join(", ");
        ctx.ui.notify(`Coordinator mode active — ${members}\n\n` + NOTIFY_INFO);
      }
      pi.setActiveTools([TOOL_NAME]);
    });

    // Register dispatch_agent tool
    pi.registerTool({
      name: TOOL_NAME,
      label: "Dispatch Agent",
      description:
        "Dispatch a task to a specialist agent. The agent will execute the task and return the result. Use the system prompt to see available agent names.",
      parameters: Type.Object({
        agent: Type.String({ description: "Agent name (case-insensitive)" }),
        task: Type.String({ description: "Task description for the agent to execute" }),
      }),

      async execute(_toolCallId, params, _signal, onUpdate, ctx) {
        return coordinator.executeDispatch(
          params as DispatchParams,
          onUpdate,
          ctx,
        );
      },

      renderCall(args, theme) {
        return coordinator.renderCall(args as Record<string, unknown>, theme);
      },

      renderResult(result, options, theme) {
        return coordinator.renderResult(result as any, options, theme);
      },
    });

    // Register set_model command
    pi.registerCommand({
      name: "set_model",
      description: "Set the model for an agent role (researcher, implementer, verifier). Use --global flag to set globally.",
      parameters: Type.Object({
        role: Type.String({ description: "Agent role (researcher, implementer, verifier)" }),
        model: Type.String({ description: "Model to use (e.g., kilo/google/gemini-2.5-flash-lite:free)" }),
        global: Type.Boolean({ description: "Set globally instead of project-specific", default: false }),
      }),
      async execute(_commandId, params) {
        if (!coordinator.modelConfigManager) {
          return { content: [{ type: "text" as const, text: "Model configuration not initialized." }], details: {} };
        }

        const { role, model, global = false } = params as { role: string; model: string; global?: boolean };
        const roleKey = role.toLowerCase() as AgentRole;

        if (!Object.values(AgentRole).includes(roleKey)) {
          return {
            content: [{ type: "text" as const, text: `Invalid role: ${role}. Valid roles: researcher, implementer, verifier.` }],
            details: { role, model, global },
          };
        }

        coordinator.modelConfigManager.setModel(roleKey, model, global);
        return {
          content: [{ type: "text" as const, text: `Model set to ${model} for ${role} agent${global ? " (global)" : " (project)"}.` }],
          details: { role, model, global },
        };
      },
    });

    // Register set_prompt command
    pi.registerCommand({
      name: "set_prompt",
      description: "Set the system prompt for an agent role (researcher, implementer, verifier). Use --global flag to set globally.",
      parameters: Type.Object({
        role: Type.String({ description: "Agent role (researcher, implementer, verifier)" }),
        prompt: Type.String({ description: "System prompt to use" }),
        global: Type.Boolean({ description: "Set globally instead of project-specific", default: false }),
      }),
      async execute(_commandId, params) {
        if (!coordinator.modelConfigManager) {
          return { content: [{ type: "text" as const, text: "Model configuration not initialized." }], details: {} };
        }

        const { role, prompt, global = false } = params as { role: string; prompt: string; global?: boolean };
        const roleKey = role.toLowerCase() as AgentRole;

        if (!Object.values(AgentRole).includes(roleKey)) {
          return {
            content: [{ type: "text" as const, text: `Invalid role: ${role}. Valid roles: researcher, implementer, verifier.` }],
            details: { role, prompt, global },
          };
        }

        coordinator.modelConfigManager.setPrompt(roleKey, prompt, global);
        return {
          content: [{ type: "text" as const, text: `System prompt set for ${role} agent${global ? " (global)" : " (project)"}.` }],
          details: { role, prompt, global },
        };
      },
    });

    // Register get_models command
    pi.registerCommand({
      name: "get_models",
      description: "Get the current model configuration for all agent roles.",
      parameters: Type.Object({}),
      async execute() {
        if (!coordinator.modelConfigManager) {
          return { content: [{ type: "text" as const, text: "Model configuration not initialized." }], details: {} };
        }

        const models = coordinator.modelConfigManager.getAllModels();
        const modelList = Object.entries(models)
          .map(([role, model]) => `  ${role}: ${model}`)
          .join("\n");

        return {
          content: [{ type: "text" as const, text: `Current model configuration:\n${modelList}` }],
          details: { models },
        };
      },
    });

    // Register get_prompts command
    pi.registerCommand({
      name: "get_prompts",
      description: "Get the current system prompt configuration for all agent roles.",
      parameters: Type.Object({}),
      async execute() {
        if (!coordinator.modelConfigManager) {
          return { content: [{ type: "text" as const, text: "Model configuration not initialized." }], details: {} };
        }

        const prompts = coordinator.modelConfigManager.getAllPrompts();
        const promptList = Object.entries(prompts)
          .map(([role, prompt]) => `  ${role}: ${prompt.split("\n")[0]}...`)
          .join("\n");

        return {
          content: [{ type: "text" as const, text: `Current system prompt configuration:\n${promptList}` }],
          details: { prompts },
        };
      },
    });
  }
}

// ── Singleton instance ───────────────────────────────────────────────────

const coordinator = new Coordinator();

// ── Extension Entry Point ────────────────────────────────────────────────

export default function (pi: ExtensionAPI) {
  coordinator.register(pi);
}
