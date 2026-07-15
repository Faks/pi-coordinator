/**
 * DispatcherManager — manages agent subprocess lifecycle.
 * Spawns pi processes, parses JSON events, and handles cleanup.
 */

"use strict";

import { spawn as _spawn } from "node:child_process";
import type { AgentState, DispatchResult, DispatcherOptions } from "../interfaces/agent.js";
import { TmuxLogger } from "../utils/tmux-logger.js";
import type { ChildProcess } from "node:child_process";
import { displayName } from "../utils/helpers.js";
import {
  PI_MODE,
  PI_THINKING,
  AGENT_TIMEOUT_MS,
} from "../constants.js";
import type { AgentStatus } from "../enums/agent-status.js";
import type { ModelConfigManager } from "./model-config-manager.js";

/**
 * Manages the lifecycle of agent subprocesses.
 * Handles spawning pi processes, parsing JSON events, and cleanup.
 */
type SpawnFactory = (command: string, args: string[], options?: Record<string, unknown>) => ChildProcess;

export class DispatcherManager {
  private startTime = 0;
  private readonly spawn: SpawnFactory;
  private readonly timeoutMs: number;

  constructor(
    private readonly options: DispatcherOptions,
    private readonly logger: TmuxLogger,
    private readonly modelConfigManager?: ModelConfigManager,
    spawnFactory?: SpawnFactory,
  ) {
    this.spawn = spawnFactory || _spawn;
    this.timeoutMs = AGENT_TIMEOUT_MS;
  }

  /**
   * Dispatches a task to an agent by spawning a pi subprocess.
   * Returns a DispatchResult when the process completes.
   */
  async dispatch(agentState: AgentState, task: string): Promise<DispatchResult> {
    this.startTime = Date.now();
    agentState.status = "running" as AgentStatus;
    agentState.task = task;
    agentState.toolCount = 0;
    agentState.elapsed = 0;
    agentState.lastWork = "";
    agentState.runCount++;
    this.options.updateWidget();

    agentState.timer = setInterval(() => {
      agentState.elapsed = Date.now() - this.startTime;
      this.options.updateWidget();
    }, 1000);

    // Use configured model, or fall back to a reliable free cloud model
    // (local llama.cpp servers are often unreachable and cause hangs)
    // Priority: CLI context model > modelConfigManager per-role override > default
    const ctxModel = this.options.ctx.model
      ? `${this.options.ctx.model.provider}/${this.options.ctx.model.id}`
      : null;
    let model: string;
    if (ctxModel) {
      model = ctxModel;
    } else if (this.modelConfigManager) {
      model = this.modelConfigManager.getModel(agentState.def.name);
    } else {
      model = "kilo/google/gemini-2.5-flash-lite:free";
    }
    const agentKey = agentState.def.name.toLowerCase().replace(/\s+/g, "-");
    const sessionFile = `${this.options.sessionDir}/${agentKey}.json`;

    const args: string[] = [
      "--mode",
      PI_MODE,
      "-p",
      "--no-extensions",
      "--model",
      model,
      "--tools",
      agentState.def.tools,
      "--thinking",
      PI_THINKING,
      "--append-system-prompt",
      `in cwd, ${agentState.def.systemPrompt}`,
      "--session",
      sessionFile,
    ];
    if (agentState.sessionFile) args.push("-c");
    args.push(task);

    const chunks: string[] = [];
    let buffer = "";
    let lineBuf = "";
    const label = displayName(agentState.def.name);

    return new Promise<DispatchResult>((resolve) => {
      const bin = process.platform === "win32" ? "pi.cmd" : "pi";
      const proc = this.spawn(bin, args, {
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env },
      });

      // Kill subprocess if it hangs (e.g., model unreachable, no API key)
      const killTimer = setTimeout(() => {
        try { proc.kill(); } catch { /* already dead */ }
      }, this.timeoutMs);

      proc.stdout!.setEncoding("utf-8");
      proc.stdout!.on("data", (chunk: string) => {
        buffer += chunk;
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: unknown;
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }
          const evt = event as Record<string, unknown>;
          if (evt.type === "message_update") {
            const delta = evt.assistantMessageEvent as Record<string, unknown>;
            if (delta?.type === "text_delta") {
              const d = (delta.delta as string) || "";
              chunks.push(d);
              lineBuf += d;
              const nl = lineBuf.lastIndexOf("\n");
              if (nl !== -1) {
                const completed = lineBuf.slice(0, nl);
                lineBuf = lineBuf.slice(nl + 1);
                const lastLine = completed
                  .split("\n")
                  .filter((l) => l.trim())
                  .pop();
                if (lastLine) {
                  agentState.lastWork = lastLine;
                  this.logger.log(label, lastLine);
                }
              }
            } else if (delta?.type === "tool_execution_start") {
              agentState.toolCount++;
              const a = (delta.args as Record<string, unknown>) || {};
              const preview = Object.values(a).find(
                (v) => typeof v === "string",
              ) as string | undefined;
              this.logger.log(
                label,
                preview
                  ? `→ ${(delta.toolName as string)}: ${preview}`
                  : `→ ${(delta.toolName as string)}`,
              );
            } else if (delta?.type === "tool_execution_end") {
              this.logger.log(
                label,
                `${(delta.isError as boolean) ? "✗" : "✓"} ${(delta.toolName as string)}`,
              );
            }
          }
        }
      });

      proc.stderr!.setEncoding("utf-8");
      proc.stderr!.on("data", () => {});

      proc.on("close", (code: number | null) => {
        clearTimeout(killTimer);
        if (buffer.trim()) {
          let evt: unknown;
          try {
            evt = JSON.parse(buffer);
          } catch {
            /* ignore */
          }
          const e = evt as Record<string, unknown>;
          if (e?.type === "message_update") {
            const delta = e.assistantMessageEvent as Record<string, unknown>;
            if (delta?.type === "text_delta")
              chunks.push((delta.delta as string) || "");
          }
        }
        clearInterval(agentState.timer);
        agentState.elapsed = Date.now() - this.startTime;
        agentState.status = code === 0 ? "done" as AgentStatus : "error" as AgentStatus;
        if (code === 0) agentState.sessionFile = sessionFile;

        const full = chunks.join("");
        agentState.lastWork =
          full.split("\n").filter((l) => l.trim()).pop() || "";
        this.options.updateWidget();

        this.options.ctx.ui.notify(
          `${displayName(agentState.def.name)} ${agentState.status} in ${Math.round(agentState.elapsed / 1000)}s`,
          agentState.status === "done" ? "success" : "error",
        );

        resolve({ output: full, exitCode: code ?? 1, elapsed: agentState.elapsed });
      });

      proc.on("error", (err: NodeJS.ErrnoException) => {
        clearTimeout(killTimer);
        clearInterval(agentState.timer);
        agentState.status = "error" as AgentStatus;
        agentState.lastWork = `Error: ${err.message}`;
        this.options.updateWidget();
        resolve({
          output: `Error spawning agent: ${err.message}`,
          exitCode: 1,
          elapsed: Date.now() - this.startTime,
        });
      });
    });
  }
}
