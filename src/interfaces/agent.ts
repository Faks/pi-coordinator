
/**
 * Agent-related interfaces for the coordinator extension.
 */

import type { AgentRole } from "../enums/agent-role.js";
import type { AgentStatus } from "../enums/agent-status.js";

/**
 * Definition of an agent — its name, description, tools, system prompt, model, and custom prompt.
 */
export interface AgentDef {
  name: AgentRole;
  description: string;
  tools: string;
  systemPrompt: string;
  model?: string; // Optional per-agent model override
  customSystemPrompt?: string; // Optional custom system prompt for this agent
}

/**
 * Runtime state of an agent during a session.
 */
export interface AgentState {
  def: AgentDef;
  status: AgentStatus;
  task: string;
  toolCount: number;
  elapsed: number;
  lastWork: string;
  sessionFile: string | null;
  runCount: number;
  timer?: ReturnType<typeof setInterval>;
}

/**
 * Parameters passed to the dispatch_agent tool.
 */
export interface DispatchParams {
  agent: string;
  task: string;
}

/**
 * Result returned from dispatching an agent.
 */
export interface DispatchResult {
  output: string;
  exitCode: number;
  elapsed: number;
}

/**
 * Options for initializing the agent manager.
 */
export interface AgentManagerOptions {
  sessionDir: string;
  modelConfigManager?: unknown; // Will be typed as ModelConfigManager once we import it
}

/**
 * Options for the dispatcher.
 */
export interface DispatcherOptions {
  sessionDir: string;
  ctx: {
    model?: { provider: string; id: string };
    ui: { notify(msg: string, type?: string): void };
  };
  updateWidget: () => void;
}
