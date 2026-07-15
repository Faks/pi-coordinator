"use strict";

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
} from "../constants.js";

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
 * Formats elapsed milliseconds into a human-readable seconds string.
 */
export function formatElapsed(ms: number): string {
  return `${Math.round(ms / 1000)}s`;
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
