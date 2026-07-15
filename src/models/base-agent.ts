/**
 * Abstract base class for agent state management.
 * Provides common functionality for status transitions, timer management,
 * and agent state lifecycle.
 */

import type { AgentDef, AgentState } from "../interfaces/agent.js";
import type { AgentStatus } from "../enums/agent-status.js";
import { STATUS_UPDATE_INTERVAL } from "../constants.js";

/**
 * Abstract base class for managing agent state.
 * All concrete agent types (ResearcherAgent, ImplementerAgent, VerifierAgent)
 * inherit from this class.
 */
export abstract class BaseAgent {
  protected state: AgentState;
  private timer: ReturnType<typeof setInterval> | undefined;
  protected startTime = 0;

  constructor(def: AgentDef, sessionFile: string | null) {
    this.state = {
      def,
      status: "idle" as AgentStatus,
      task: "",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile,
      runCount: 0,
    };
  }

  /**
   * Returns the current agent state.
   */
  get stateValue(): AgentState {
    return this.state;
  }

  /**
   * Returns the agent's role name.
   */
  get name(): string {
    return this.state.def.name;
  }

  /**
   * Returns the agent's display name (e.g., "Researcher").
   */
  get displayName(): string {
    return this.name
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  /**
   * Returns whether the agent is currently running.
   */
  get isRunning(): boolean {
    return this.state.status === "running";
  }

  /**
   * Returns whether the agent has completed successfully.
   */
  get isDone(): boolean {
    return this.state.status === "done";
  }

  /**
   * Transitions the agent to the running state and starts the timer.
   */
  start(task: string, updateWidget: () => void): void {
    this.startTime = Date.now();
    this.state.status = "running";
    this.state.task = task;
    this.state.toolCount = 0;
    this.state.elapsed = 0;
    this.state.lastWork = "";
    this.state.runCount++;
    updateWidget();

    this.state.timer = setInterval(() => {
      this.state.elapsed = Date.now() - this.startTime;
      updateWidget();
    }, STATUS_UPDATE_INTERVAL);
  }

  /**
   * Transitions the agent to the terminal state (done or error) and stops the timer.
   */
  stop(status: "done" | "error", updateWidget: () => void): void {
    if (this.state.timer) {
      clearInterval(this.state.timer);
      this.state.timer = undefined;
    }
    this.state.elapsed = Date.now() - this.startTime;
    this.state.status = status;
    updateWidget();
  }

  /**
   * Updates the agent's last work message.
   */
  updateLastWork(line: string): void {
    this.state.lastWork = line;
  }

  /**
   * Increments the tool execution count.
   */
  incrementToolCount(): void {
    this.state.toolCount++;
  }

  /**
   * Sets the session file path for this agent.
   */
  setSessionFile(path: string): void {
    this.state.sessionFile = path;
  }

  /**
   * Abstract method — concrete implementations must define how to process
   * incoming text from the subprocess.
   */
  abstract processText(text: string): void;

  /**
   * Abstract method — concrete implementations must define how to handle
   * tool execution events.
   */
  abstract handleToolExecution(
    eventType: "start" | "end",
    toolName: string,
    isError?: boolean,
    preview?: string,
  ): void;
}
