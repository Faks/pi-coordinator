/**
 * Integration tests for error handling scenarios.
 * Tests graceful handling of missing pi binary, malformed JSON, and timeouts.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { TmuxLogger } from "../../src/utils/tmux-logger.js";
import { DispatcherManager } from "../../src/managers/dispatcher-manager.js";
import type { AgentState, DispatcherOptions, DispatchResult } from "../../src/interfaces/agent.js";
import { AgentRole } from "../../src/enums/agent-role.js";
import type { ChildProcess } from "node:child_process";
import { createMockModelConfigManager } from "../mocks.js";

describe("Integration: Error Handling", () => {
  let mockUpdateWidget: ReturnType<typeof vi.fn>;
  let mockNotify: ReturnType<typeof vi.fn>;
  let mockCtx: DispatcherOptions["ctx"];
  let mockOptions: DispatcherOptions;
  let logger: TmuxLogger;
  let modelConfigManager: ReturnType<typeof createMockModelConfigManager>;

  beforeEach(() => {
    mockUpdateWidget = vi.fn();
    mockNotify = vi.fn();
    mockCtx = { ui: { notify: mockNotify } };
    mockOptions = {
      sessionDir: "/tmp/test-sessions",
      ctx: mockCtx,
      updateWidget: mockUpdateWidget,
    };
    logger = new TmuxLogger("/tmp");
    modelConfigManager = createMockModelConfigManager();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should handle spawn error gracefully", async () => {
    const mockErrorSpawn = vi.fn<() => ChildProcess>(() => {
      const mockProc = {
        stdout: { setEncoding: vi.fn(), on: vi.fn() },
        stderr: { setEncoding: vi.fn(), on: vi.fn() },
        on: vi.fn((event: string, cb: (err: NodeJS.ErrnoException) => void) => {
          if (event === "error") {
            cb(new Error("ENOENT: pi binary not found"));
          }
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const agentState: AgentState = {
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test agent",
        tools: "read,write,grep,find,ls",
        systemPrompt: "Test system prompt",
      },
      status: "idle",
      task: "Test task",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile: null,
      runCount: 0,
    };

    const dispatcher = new DispatcherManager(mockOptions, logger, modelConfigManager, mockErrorSpawn);
    const result: DispatchResult = await dispatcher.dispatch(agentState, "Test task");

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("Error spawning agent");
    expect(result.output).toContain("pi binary not found");
    expect(agentState.status).toBe("error");
    expect(agentState.lastWork).toContain("Error:");
    // notify is called on close, not on spawn error
    expect(mockNotify).not.toHaveBeenCalled();
  });

  it("should handle malformed JSON in stdout", async () => {
    let dataCallback: ((chunk: string) => void) | null = null;
    let closeCallback: ((code: number | null) => void) | null = null;

    const mockSpawn = vi.fn<() => ChildProcess>(() => {
      const mockProc = {
        stdout: {
          setEncoding: vi.fn(),
          on: vi.fn((event: string, cb: (chunk: string) => void) => {
            if (event === "data") {
              dataCallback = cb;
            }
            return mockProc;
          }),
        },
        stderr: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        on: vi.fn((event: string, cb: (code: number | null) => void) => {
          if (event === "close") {
            closeCallback = cb;
          }
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const agentState: AgentState = {
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test agent",
        tools: "read,write,grep,find,ls",
        systemPrompt: "Test system prompt",
      },
      status: "idle",
      task: "Test task",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile: null,
      runCount: 0,
    };

    const dispatcher = new DispatcherManager(mockOptions, logger, modelConfigManager, mockSpawn);
    const dispatchPromise = dispatcher.dispatch(agentState, "Test task");

    // Simulate malformed JSON data
    if (dataCallback) {
      dataCallback("this is not valid json\n");
      dataCallback("more garbage {invalid\n");
    }

    // Simulate process close
    if (closeCallback) {
      closeCallback(0);
    }

    const result: DispatchResult = await dispatchPromise;

    expect(result.exitCode).toBe(0);
    expect(agentState.status).toBe("done");
  });

  it("should handle empty stdout gracefully", async () => {
    const mockSpawn = vi.fn<() => ChildProcess>(() => {
      const mockProc = {
        stdout: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        stderr: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        on: vi.fn((event: string, cb: (code: number | null) => void) => {
          if (event === "close") {
            cb(0);
          }
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const agentState: AgentState = {
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test agent",
        tools: "read,write,grep,find,ls",
        systemPrompt: "Test system prompt",
      },
      status: "idle",
      task: "Test task",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile: null,
      runCount: 0,
    };

    const dispatcher = new DispatcherManager(mockOptions, logger, modelConfigManager, mockSpawn);
    const result: DispatchResult = await dispatcher.dispatch(agentState, "Test task");

    expect(result.exitCode).toBe(0);
    expect(agentState.status).toBe("done");
  });

  it("should handle non-zero exit code", async () => {
    const mockSpawn = vi.fn<() => ChildProcess>(() => {
      const mockProc = {
        stdout: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        stderr: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        on: vi.fn((event: string, cb: (code: number | null) => void) => {
          if (event === "close") {
            cb(1); // Non-zero exit code
          }
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const agentState: AgentState = {
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test agent",
        tools: "read,write,grep,find,ls",
        systemPrompt: "Test system prompt",
      },
      status: "idle",
      task: "Test task",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile: null,
      runCount: 0,
    };

    const dispatcher = new DispatcherManager(mockOptions, logger, modelConfigManager, mockSpawn);
    const result: DispatchResult = await dispatcher.dispatch(agentState, "Test task");

    expect(result.exitCode).toBe(1);
    expect(agentState.status).toBe("error");
    expect(mockNotify).toHaveBeenCalledWith(
      expect.stringContaining("error"),
      "error",
    );
  });

  it("should handle null exit code", async () => {
    const mockSpawn = vi.fn<() => ChildProcess>(() => {
      const mockProc = {
        stdout: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        stderr: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        on: vi.fn((event: string, cb: (code: number | null) => void) => {
          if (event === "close") {
            cb(null); // Null exit code (killed signal)
          }
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const agentState: AgentState = {
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test agent",
        tools: "read,write,grep,find,ls",
        systemPrompt: "Test system prompt",
      },
      status: "idle",
      task: "Test task",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile: null,
      runCount: 0,
    };

    const dispatcher = new DispatcherManager(mockOptions, logger, modelConfigManager, mockSpawn);
    const result: DispatchResult = await dispatcher.dispatch(agentState, "Test task");

    expect(result.exitCode).toBe(1);
    expect(agentState.status).toBe("error");
  });

  it("should handle buffer content on close (trailing JSON)", async () => {
    let dataCallback: ((chunk: string) => void) | null = null;
    let closeCallback: ((code: number | null) => void) | null = null;

    const mockSpawn = vi.fn<() => ChildProcess>(() => {
      const mockProc = {
        stdout: {
          setEncoding: vi.fn(),
          on: vi.fn((event: string, cb: (chunk: string) => void) => {
            if (event === "data") {
              dataCallback = cb;
            }
            return mockProc;
          }),
        },
        stderr: {
          setEncoding: vi.fn(),
          on: vi.fn(() => mockProc),
        },
        on: vi.fn((event: string, cb: (code: number | null) => void) => {
          if (event === "close") {
            closeCallback = cb;
          }
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const agentState: AgentState = {
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test agent",
        tools: "read,write,grep,find,ls",
        systemPrompt: "Test system prompt",
      },
      status: "idle",
      task: "Test task",
      toolCount: 0,
      elapsed: 0,
      lastWork: "",
      sessionFile: null,
      runCount: 0,
    };

    const dispatcher = new DispatcherManager(mockOptions, logger, modelConfigManager, mockSpawn);
    const dispatchPromise = dispatcher.dispatch(agentState, "Test task");

    // Simulate data that leaves trailing content in buffer
    if (dataCallback) {
      dataCallback('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"Hello"}}\n');
      // Buffer would have partial content here
    }

    if (closeCallback) {
      closeCallback(0);
    }

    const result: DispatchResult = await dispatchPromise;

    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("Hello");
  });
});
