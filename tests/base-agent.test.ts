import { describe, expect, it, vi, beforeEach } from "vitest";
import { BaseAgent } from "../src/models/base-agent.js";
import { AgentRole } from "../src/enums/agent-role.js";
import { AgentStatus } from "../src/enums/agent-status.js";
import { createMockAgentDef, createMockAgentState } from "./mocks.js";

// Concrete implementation for testing
class TestAgent extends BaseAgent {
  lastProcessedText = "";
  lastToolExecution: { eventType: string; toolName: string; isError?: boolean; preview?: string } | null = null;

  processText(text: string): void {
    this.lastProcessedText = text;
  }

  handleToolExecution(
    eventType: "start" | "end",
    toolName: string,
    isError?: boolean,
    preview?: string,
  ): void {
    this.lastToolExecution = { eventType, toolName, isError, preview };
  }
}

describe("models/base-agent.ts", () => {
  let agent: TestAgent;
  let updateWidget: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    updateWidget = vi.fn();
    const def = createMockAgentDef({
      name: AgentRole.RESEARCHER,
    });
    agent = new TestAgent(def, null);
  });

  describe("constructor", () => {
    it("should initialize with idle status", () => {
      expect(agent.stateValue.status).toBe("idle");
    });

    it("should initialize with empty task", () => {
      expect(agent.stateValue.task).toBe("");
    });

    it("should initialize with zero tool count", () => {
      expect(agent.stateValue.toolCount).toBe(0);
    });

    it("should initialize with zero elapsed", () => {
      expect(agent.stateValue.elapsed).toBe(0);
    });

    it("should initialize with empty last work", () => {
      expect(agent.stateValue.lastWork).toBe("");
    });

    it("should initialize with zero run count", () => {
      expect(agent.stateValue.runCount).toBe(0);
    });
  });

  describe("name", () => {
    it("should return the agent name", () => {
      expect(agent.name).toBe("researcher");
    });
  });

  describe("displayName", () => {
    it("should return capitalized name", () => {
      expect(agent.displayName).toBe("Researcher");
    });

    it("should handle hyphenated names", () => {
      const def = createMockAgentDef({ name: AgentRole.IMPLEMENTER });
      const implAgent = new TestAgent(def, null);
      expect(implAgent.displayName).toBe("Implementer");
    });
  });

  describe("isRunning", () => {
    it("should be false when idle", () => {
      expect(agent.isRunning).toBe(false);
    });

    it("should be true when running", () => {
      agent.start("test task", updateWidget);
      expect(agent.isRunning).toBe(true);
    });

    it("should be false when done", () => {
      agent.start("test task", updateWidget);
      agent.stop("done", updateWidget);
      expect(agent.isRunning).toBe(false);
    });
  });

  describe("isDone", () => {
    it("should be false when idle", () => {
      expect(agent.isDone).toBe(false);
    });

    it("should be false when running", () => {
      agent.start("test task", updateWidget);
      expect(agent.isDone).toBe(false);
    });

    it("should be true when done", () => {
      agent.start("test task", updateWidget);
      agent.stop("done", updateWidget);
      expect(agent.isDone).toBe(true);
    });
  });

  describe("start", () => {
    it("should set status to running", () => {
      agent.start("test task", updateWidget);
      expect(agent.stateValue.status).toBe("running");
    });

    it("should set the task", () => {
      agent.start("test task", updateWidget);
      expect(agent.stateValue.task).toBe("test task");
    });

    it("should reset tool count", () => {
      agent.stateValue.toolCount = 5;
      agent.start("test task", updateWidget);
      expect(agent.stateValue.toolCount).toBe(0);
    });

    it("should reset elapsed", () => {
      agent.stateValue.elapsed = 1000;
      agent.start("test task", updateWidget);
      expect(agent.stateValue.elapsed).toBe(0);
    });

    it("should reset last work", () => {
      agent.stateValue.lastWork = "old work";
      agent.start("test task", updateWidget);
      expect(agent.stateValue.lastWork).toBe("");
    });

    it("should increment run count", () => {
      agent.stateValue.runCount = 2;
      agent.start("test task", updateWidget);
      expect(agent.stateValue.runCount).toBe(3);
    });

    it("should call updateWidget", () => {
      agent.start("test task", updateWidget);
      expect(updateWidget).toHaveBeenCalled();
    });

    it("should start a timer", () => {
      const clearIntervalSpy = vi.spyOn(global, "clearInterval");
      agent.start("test task", updateWidget);
      // Timer is stored in the state object
      expect((agent.stateValue as any).timer).toBeDefined();
      clearIntervalSpy.mockRestore();
    });
  });

  describe("stop", () => {
    it("should set status to done", () => {
      agent.start("test task", updateWidget);
      agent.stop("done", updateWidget);
      expect(agent.stateValue.status).toBe("done");
    });

    it("should set status to error", () => {
      agent.start("test task", updateWidget);
      agent.stop("error", updateWidget);
      expect(agent.stateValue.status).toBe("error");
    });

    it("should clear the timer", () => {
      agent.start("test task", updateWidget);
      const clearIntervalSpy = vi.spyOn(global, "clearInterval");
      agent.stop("done", updateWidget);
      // Just verify clearInterval was called with a timer
      expect(clearIntervalSpy).toHaveBeenCalled();
      clearIntervalSpy.mockRestore();
    });

    it("should set timer to undefined after stop", () => {
      agent.start("test task", updateWidget);
      expect((agent.stateValue as any).timer).toBeDefined();
      agent.stop("done", updateWidget);
      expect((agent.stateValue as any).timer).toBeUndefined();
    });

    it("should call updateWidget", () => {
      agent.start("test task", updateWidget);
      agent.stop("done", updateWidget);
      expect(updateWidget).toHaveBeenCalled();
    });

    it("should update elapsed time", () => {
      agent.start("test task", updateWidget);
      vi.useFakeTimers();
      vi.advanceTimersByTime(5000);
      agent.stop("done", updateWidget);
      expect(agent.stateValue.elapsed).toBeGreaterThanOrEqual(5000);
      vi.useRealTimers();
    });
  });

  describe("updateLastWork", () => {
    it("should update last work", () => {
      agent.updateLastWork("new work");
      expect(agent.stateValue.lastWork).toBe("new work");
    });
  });

  describe("incrementToolCount", () => {
    it("should increment tool count", () => {
      agent.incrementToolCount();
      expect(agent.stateValue.toolCount).toBe(1);
    });

    it("should increment multiple times", () => {
      agent.incrementToolCount();
      agent.incrementToolCount();
      agent.incrementToolCount();
      expect(agent.stateValue.toolCount).toBe(3);
    });
  });

  describe("setSessionFile", () => {
    it("should set session file", () => {
      agent.setSessionFile("/tmp/session.json");
      expect(agent.stateValue.sessionFile).toBe("/tmp/session.json");
    });
  });

  describe("abstract methods", () => {
    it("should allow processText implementation", () => {
      agent.processText("test text");
      expect(agent.lastProcessedText).toBe("test text");
    });

    it("should allow handleToolExecution implementation", () => {
      agent.handleToolExecution("start", "read", false, "file.txt");
      expect(agent.lastToolExecution).toEqual({
        eventType: "start",
        toolName: "read",
        isError: false,
        preview: "file.txt",
      });
    });
  });
});
