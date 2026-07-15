/**
 * AgentManager — manages the AgentTeam lifecycle.
 * Handles initialization, lookup, and status transitions.
 */

"use strict";

import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { AgentDef, AgentState, AgentManagerOptions } from "../interfaces/agent.js";
import type { AgentStatus } from "../enums/agent-status.js";
import { AgentRole } from "../enums/agent-role.js";
import {
  IMPLEMENTER_TOOLS,
  RESEARCHER_TOOLS,
  VERIFIER_TOOLS,
} from "../constants.js";
import { displayName } from "../utils/helpers.js";

/**
 * Agent definitions for the three core roles.
 */
const AGENT_TEMPLATES: AgentDef[] = [
  {
    name: AgentRole.RESEARCHER,
    description:
      "Read-only codebase investigator. Explores structure, reads files, greps for patterns, and writes findings to the scratchpad. Never modifies source files.",
    tools: RESEARCHER_TOOLS,
    systemPrompt: `You are a researcher agent. You investigate codebases and write findings.
You have READ-ONLY access to the codebase. Never modify source files (you may only write to the scratchpad directory you are given).
When dispatched, focus on your assigned investigation angle only.
Write your findings to the scratchpad file path specified in your task.
Be specific: include file paths, line numbers, function names, and exact code snippets.`,
  },
  {
    name: AgentRole.IMPLEMENTER,
    description:
      "Code writer. Implements changes based on a precise spec written by the coordinator. Works serially, one file set at a time.",
    tools: IMPLEMENTER_TOOLS,
    systemPrompt: `You are an implementer agent. You write code based on exact specs.
You will be given a precise implementation spec with specific file paths, line numbers, and exactly what to change.
Follow the spec exactly. Do not improvise or expand scope.
After implementing, write a brief summary of what you changed to the scratchpad file path specified in your task.`,
  },
  {
    name: AgentRole.VERIFIER,
    description:
      "Quality gate. Verifies that implemented changes actually work. Runs tests, checks types, reads diffs. Never the same agent that implemented.",
    tools: VERIFIER_TOOLS,
    systemPrompt: `You are a verifier agent. You verify that code changes work correctly.
You are NOT the implementer — approach verification with genuine skepticism.
Verification means PROVING the code works, not confirming it exists.
Run tests, check for type errors, read the actual changed code carefully.
Investigate any failures rather than dismissing them as unrelated.
Write your verification report to the scratchpad file path specified in your task.`,
  },
];

/**
 * Manages the agent team — initialization, lookup, and catalog generation.
 */
export class AgentManager {
  private agents: Map<string, AgentState> = new Map();

  /**
   * Returns all agent states.
   */
  get states(): Map<string, AgentState> {
    return this.agents;
  }

  /**
   * Returns the number of agents.
   */
  get size(): number {
    return this.agents.size;
  }

  /**
   * Initializes the agent team with the given options.
   */
  initialize(options: AgentManagerOptions): void {
    if (!existsSync(options.sessionDir)) {
      mkdirSync(options.sessionDir, { recursive: true });
    }

    this.agents.clear();
    for (const def of AGENT_TEMPLATES) {
      const key = def.name.toLowerCase().replace(/\s+/g, "-");
      const sessionFile = join(options.sessionDir, `${key}.json`);
      this.agents.set(def.name.toLowerCase(), {
        def,
        status: "idle" as AgentStatus,
        task: "",
        toolCount: 0,
        elapsed: 0,
        lastWork: "",
        sessionFile: existsSync(sessionFile) ? sessionFile : null,
        runCount: 0,
      });
    }
  }

  /**
   * Gets an agent state by name (case-insensitive).
   */
  getAgent(name: string): AgentState | undefined {
    return this.agents.get(name.toLowerCase());
  }

  /**
   * Returns the display names of all agents.
   */
  getMemberNames(): string[] {
    return Array.from(this.agents.values()).map((s) => displayName(s.def.name));
  }

  /**
   * Returns the agent catalog string for the system prompt.
   */
  getCatalogString(): string {
    return Array.from(this.agents.values())
      .map(
        (s) =>
          `### ${displayName(s.def.name)}\n**Dispatch as:** \`${s.def.name}\`\n${s.def.description}\n**Tools:** ${s.def.tools}`,
      )
      .join("\n\n");
  }
}
