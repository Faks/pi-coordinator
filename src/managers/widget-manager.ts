/**
 * WidgetManager — manages the TUI widget lifecycle.
 * Handles animation frames, rendering, and invalidation.
 */

"use strict";

import { Text } from "@earendil-works/pi-tui";
import type { AgentState } from "../interfaces/agent.js";
import type { AgentStatus } from "../enums/agent-status.js";
import {
  WIDGET_COLUMNS,
  WIDGET_GAP,
} from "../constants.js";
import {
  displayName,
  renderAnimatedDots,
  getStatusColor,
  getStatusIcon,
  truncate,
} from "../utils/helpers.js";

/**
 * Manages the TUI widget — grid layout for agent status cards.
 */
export class WidgetManager {
  private frame = 0;
  private text: Text | null = null;
  private invalidateCb: (() => void) | null = null;

  constructor(
    private readonly getStates: () => Map<string, AgentState>,
  ) {}

  /**
   * Creates the widget factory for the TUI.
   */
  createFactory(): (
    tui: unknown,
    theme: { fg(c: string, t: string): string; bold(t: string): string },
  ) => { render(width: number): string[]; invalidate(): void } {
    const manager = this;
    const getStates = this.getStates;
    return (
      tui: unknown,
      theme: { fg(c: string, t: string): string; bold(t: string): string },
    ) => {
      manager.text = new Text("", 0, 1);
      manager.invalidateCb = () =>
        (tui as { requestRender(): void }).requestRender();

      return {
        render(width: number): string[] {
          const states = getStates();
          if (states.size === 0) {
            manager.text!.setText(
              theme.fg("dim", "No agents found. Add .md files to agents/"),
            );
            return manager.text!.render(width);
          }

          const cols = WIDGET_COLUMNS;
          const gap = WIDGET_GAP;
          const colWidth = Math.floor(
            (width - gap * (cols - 1)) / cols,
          );
          const agents = Array.from(states.values());
          const rows: string[][] = [];

          for (let i = 0; i < agents.length; i += cols) {
            const rowAgents = agents.slice(i, i + cols);
            const cards = rowAgents.map((a) =>
              manager.renderCard(a, colWidth, theme),
            );
            while (cards.length < cols)
              cards.push(Array(1).fill(" ".repeat(colWidth)));
            const firstCard = cards[0];
            if (!firstCard) continue;
            const cardHeight = firstCard.length;
            for (let line = 0; line < cardHeight; line++) {
              rows.push(cards.map((card) => card[line] || ""));
            }
          }

          const output = rows.map((cols) =>
            cols.join(" ".repeat(gap)),
          );
          manager.text!.setText(output.join("\n"));
          return manager.text!.render(width);
        },
        invalidate() {
          manager.text!.invalidate();
        },
      };
    };
  }

  /**
   * Invalidates the widget, triggering a re-render.
   */
  invalidate(): void {
    if (this.invalidateCb) this.invalidateCb();
  }

  /**
   * Ticks the animation frame counter.
   */
  tick(): void {
    this.frame++;
  }

  private renderCard(
    state: AgentState,
    colWidth: number,
    theme: { fg(c: string, t: string): string; bold(t: string): string },
  ): string[] {
    const statusColor = getStatusColor(state.status as AgentStatus);
    const statusIcon = getStatusIcon(state.status as AgentStatus);
    const name = displayName(state.def.name);
    const timeStr =
      state.status !== "idle" ? ` ${Math.round(state.elapsed / 1000)}s` : "";
    const statusStr = `${statusIcon}${timeStr}`;
    const nameMaxLen = colWidth - statusStr.length - 2;
    const truncatedName = truncate(name, nameMaxLen);
    const dots = Math.max(1, colWidth - truncatedName.length - statusStr.length - 2);
    const dotsStr =
      state.status === "running"
        ? renderAnimatedDots(dots, this.frame, theme)
        : theme.fg("dim", "·".repeat(dots));

    return [
      theme.fg("accent", theme.bold(truncatedName)) +
        " " +
        dotsStr +
        " " +
        theme.fg(statusColor, statusStr),
    ];
  }
}
