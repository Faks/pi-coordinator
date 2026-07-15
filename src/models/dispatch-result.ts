"use strict";

/**
 * DispatchResult model with helper methods.
 */

import { formatElapsed, formatOutput } from "../utils/helpers.js";
import type { DispatchResult as DispatchResultInterface } from "../interfaces/agent.js";

/**
 * Model for dispatch results with formatting helpers.
 */
export class DispatchResultModel implements DispatchResultInterface {
  constructor(
    private readonly result: DispatchResultInterface,
  ) {}

  /**
   * Returns the raw output.
   */
  get output(): string {
    return this.result.output;
  }

  /**
   * Returns the exit code.
   */
  get exitCode(): number {
    return this.result.exitCode;
  }

  /**
   * Returns the elapsed time in milliseconds.
   */
  get elapsed(): number {
    return this.result.elapsed;
  }

  /**
   * Returns a formatted summary string.
   */
  get summary(): string {
    const status = this.result.exitCode === 0 ? "done" : "error";
    return `[${this.result.output.slice(0, 20)}] ${status} in ${formatElapsed(this.result.elapsed)}`;
  }

  /**
   * Returns the output formatted for display (truncated if needed).
   */
  get formattedOutput(): string {
    return formatOutput(this.result.output);
  }

  /**
   * Returns the status string.
   */
  get status(): string {
    return this.result.exitCode === 0 ? "done" : "error";
  }
}
