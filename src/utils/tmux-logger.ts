"use strict";

/**
 * Tmux log utility — manages a tmux pane that tails agent output.
 */

import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { TMUX_PANE_SIZE } from "../constants.js";

/**
 * Manages a tmux log pane for viewing agent output in real-time.
 */
export class TmuxLogger {
  private logFile: string | null = null;

  constructor(private readonly cwd: string) {
    this.init();
  }

  private init(): void {
    if (!process.env.TMUX) return;

    this.logFile = join(tmpdir(), `pi-agents-${Date.now()}.log`);
    writeFileSync(this.logFile, "");

    const pane = process.env.TMUX_PANE;
    spawn("tmux", [
      "split-window",
      "-v",
      "-d",
      `-l ${TMUX_PANE_SIZE}`,
      "-c",
      this.cwd,
      ...(pane ? ["-t", pane] : []),
      "tail",
      "-f",
      this.logFile!,
    ]);
  }

  /**
   * Logs a line to the tmux log file.
   */
  log(agentName: string, line: string): void {
    if (!this.logFile) return;
    try {
      appendFileSync(this.logFile, `[${agentName}] ${line}\n`);
    } catch {
      // Ignore errors — tmux pane may have been closed
    }
  }
}
