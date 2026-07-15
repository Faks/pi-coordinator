
/**
 * Common utility functions used across the coordinator extension.
 */

import { AgentStatus } from "../enums/agent-status.js";
import {
  DOTS_COLORS,
  DOTS_GROUP_SIZE,
  DOTS_PERIOD,
  MAX_EXPANDED_OUTPUT_LENGTH,
  MAX_OUTPUT_LENGTH,
  DEFAULT_AGENT_MODELS,
  DEFAULT_MODEL_FALLBACK,
} from "../constants.js";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Converts a kebab-case agent name to a display name.
 * "researcher" → "Researcher", "agent-name" → "Agent Name"
 */
export function displayName(name: string): string {
  return name
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Truncates a string to a maximum length, appending an ellipsis.
 */
export function truncate(s: string, maxLength: number): string {
  return s.length > maxLength ? s.slice(0, maxLength) + "…" : s;
}

/**
 * Truncates output to the maximum length with a [...truncated] suffix.
 */
export function formatOutput(output: string): string {
  if (output.length <= MAX_OUTPUT_LENGTH) return output;
  return output.slice(0, MAX_OUTPUT_LENGTH) + "\n\n... [truncated]";
}

/**
 * Truncates expanded output to the maximum length with a [...truncated] suffix.
 */
export function formatExpandedOutput(output: string): string {
  if (output.length <= MAX_EXPANDED_OUTPUT_LENGTH) return output;
  return output.slice(0, MAX_EXPANDED_OUTPUT_LENGTH) + "\n... [truncated]";
}

/**
 * Gets the status color for an agent status.
 */
export function getStatusColor(status: AgentStatus): string {
  switch (status) {
    case AgentStatus.IDLE:
      return "dim";
    case AgentStatus.RUNNING:
      return "accent";
    case AgentStatus.DONE:
      return "success";
    case AgentStatus.ERROR:
      return "error";
  }
}

/**
 * Gets the status icon for an agent status.
 */
export function getStatusIcon(status: AgentStatus): string {
  switch (status) {
    case AgentStatus.IDLE:
      return "○";
    case AgentStatus.RUNNING:
      return "●";
    case AgentStatus.DONE:
      return "✓";
    case AgentStatus.ERROR:
      return "✗";
  }
}

/**
 * Resolves the model to use for a given agent role.
 *
 * Priority:
 * 1. Per-mode config from `.pi/agent-models.json` (if it exists)
 * 2. Default model for the role from DEFAULT_AGENT_MODELS
 * 3. Context model from pi (if provided)
 * 4. Global fallback DEFAULT_MODEL_FALLBACK
 *
 * @param agentRole - The agent role (e.g., "researcher", "implementer", "verifier")
 * @param cwd - The current working directory (for reading config)
 * @param ctxModel - Optional context model from pi runtime
 * @returns The resolved model string (e.g., "kilo/google/gemini-2.5-flash-lite:free")
 */
export function resolveModel(
  agentRole: string,
  cwd: string,
  ctxModel?: { provider: string; id: string },
): string {
  const roleKey = agentRole.toLowerCase();

  // 1. Try per-mode config file
  const configPath = join(cwd, ".pi", "agent-models.json");
  if (existsSync(configPath)) {
    try {
      const raw = readFileSync(configPath, "utf-8");
      const config = JSON.parse(raw) as Record<string, string>;
      if (config[roleKey]) {
        return config[roleKey];
      }
    } catch {
      // Config file is invalid — fall through to defaults
    }
  }

  // 2. Use default model for this role
  if (DEFAULT_AGENT_MODELS[roleKey]) {
    return DEFAULT_AGENT_MODELS[roleKey];
  }

  // 3. Fall back to context model if available
  if (ctxModel) {
    return `${ctxModel.provider}/${ctxModel.id}`;
  }

  // 4. Global fallback
  return DEFAULT_MODEL_FALLBACK;
}

/**
 * Renders animated dots for the widget.
 */
export function renderAnimatedDots(
  n: number,
  frame: number,
  theme: { fg(c: string, t: string): string },
): string {
  let result = "";
  for (let i = 0; i < n; i++) {
    const shifted = i - frame;
    const pos = ((shifted % DOTS_PERIOD) + DOTS_PERIOD) % DOTS_PERIOD;
    if (pos < DOTS_GROUP_SIZE) {
      const gi =
        ((Math.floor((shifted - pos) / DOTS_PERIOD)) %
          DOTS_COLORS.length +
          DOTS_COLORS.length) %
        DOTS_COLORS.length;
      const color = DOTS_COLORS[gi]!;
      result += theme.fg(color, "·");
    } else {
      result += theme.fg("dim", "·");
    }
  }
  return result;
}
