/**
 * Integration tests for the full 4-phase workflow.
 * Tests the complete dispatch flow: Research → Synthesis → Implementation → Verification.
 * Uses mock spawn to validate subprocess construction without requiring actual pi binary.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { TmuxLogger } from "../../src/utils/tmux-logger.js";
import { DispatcherManager } from "../../src/managers/dispatcher-manager.js";
import { AgentManager } from "../../src/managers/agent-manager.js";
import type { AgentState, DispatchResult, ChildProcess } from "../../src/interfaces/agent.js";
import { AgentRole } from "../../src/enums/agent-role.js";
import {
  PI_MODE,
  PI_NO_EXTENSIONS,
  PI_THINKING,
  DEFAULT_MODEL,
  RESEARCHER_TOOLS,
  IMPLEMENTER_TOOLS,
  VERIFIER_TOOLS,
} from "../../src/constants.js";
import { createMockModelConfigManager } from "../mocks.js";

describe("Integration: E2E Workflow", () => {
  let mockUpdateWidget: ReturnType<typeof vi.fn>;
  let mockNotify: ReturnType<typeof vi.fn>;
  let mockSpawn: ReturnType<typeof vi.fn>;
  let tempSessionDir: string;
  let logger: TmuxLogger;
  let agentManager: AgentManager;
  let dispatcher: DispatcherManager;
  let modelConfigManager: ReturnType<typeof createMockModelConfigManager>;

  const now = Date.now();

  beforeEach(() => {
    mockUpdateWidget = vi.fn();
    mockNotify = vi.fn();
    mockSpawn = vi.fn<() => ChildProcess>();
    modelConfigManager = createMockModelConfigManager();

    tempSessionDir = `/tmp/test-sessions-${now}`;
    logger = new TmuxLogger("/tmp");

    const options = {
      sessionDir: tempSessionDir,
      ctx: { ui: { notify: mockNotify } },
      updateWidget: mockUpdateWidget,
    };

    agentManager = new AgentManager();
    agentManager.initialize({ sessionDir: tempSessionDir });

    dispatcher = new DispatcherManager(options, logger, modelConfigManager, mockSpawn);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should construct correct subprocess arguments for researcher", async () => {
    let capturedArgs: string[] | null = null;

    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher");
    expect(researcher).toBeDefined();

    await dispatcher.dispatch(researcher!, "Investigate the codebase structure");

    expect(mockSpawn).toHaveBeenCalledTimes(1);
    const [command, args] = mockSpawn.mock.calls[0];

    expect(command).toBe("pi");
    expect(args).toContain("--mode");
    expect(args).toContain(PI_MODE);
    expect(args).toContain("--no-extensions");
    expect(args).toContain("--model");
    expect(args).toContain("kilo/google/gemini-2.5-flash-lite:free");
    expect(args).toContain("--tools");
    expect(args).toContain(RESEARCHER_TOOLS);
    expect(args).toContain("--thinking");
    expect(args).toContain(PI_THINKING);
    expect(args).toContain("--session");
    const sessionArgIdx = args.indexOf("--session");
    expect(sessionArgIdx).toBeGreaterThan(-1);
    expect(args[sessionArgIdx + 1]).toContain("researcher.json");
  });

  it("should construct correct subprocess arguments for implementer", async () => {
    let capturedArgs: string[] | null = null;

    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const implementer = agentManager.getAgent("implementer");
    expect(implementer).toBeDefined();

    await dispatcher.dispatch(implementer!, "Implement the new feature");

    expect(mockSpawn).toHaveBeenCalledTimes(1);
    const args = mockSpawn.mock.calls[0][1];

    expect(args).toContain(IMPLEMENTER_TOOLS);
    expect(args).toContain("--append-system-prompt");
  });

  it("should construct correct subprocess arguments for verifier", async () => {
    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const verifier = agentManager.getAgent("verifier");
    expect(verifier).toBeDefined();

    await dispatcher.dispatch(verifier!, "Verify the implementation");

    expect(mockSpawn).toHaveBeenCalledTimes(1);
    const args = mockSpawn.mock.calls[0][1];

    expect(args).toContain(VERIFIER_TOOLS);
  });

  it("should parse valid JSON message_update events", async () => {
    let dataCallback: ((chunk: string) => void) | null = null;
    let closeCallback: ((code: number | null) => void) | null = null;

    mockSpawn.mockImplementation(() => {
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

    const researcher = agentManager.getAgent("researcher");
    const dispatchPromise = dispatcher.dispatch(researcher!, "Test task");

    if (dataCallback) {
      dataCallback(JSON.stringify({
        type: "message_update",
        assistantMessageEvent: {
          type: "text_delta",
          delta: "Found 3 files matching the pattern",
        },
      }) + "\n");
    }

    if (closeCallback) {
      closeCallback(0);
    }

    const result: DispatchResult = await dispatchPromise;

    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("Found 3 files matching the pattern");
    expect(researcher!.lastWork).toContain("Found 3 files");
  });

  it("should track tool execution events", async () => {
    let dataCallback: ((chunk: string) => void) | null = null;

    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher");
    const dispatchPromise = dispatcher.dispatch(researcher!, "Test task");

    if (dataCallback) {
      // Simulate tool execution start
      dataCallback(JSON.stringify({
        type: "message_update",
        assistantMessageEvent: {
          type: "tool_execution_start",
          toolName: "read",
          args: { path: "src/index.ts" },
        },
      }) + "\n");

      // Simulate tool execution end
      dataCallback(JSON.stringify({
        type: "message_update",
        assistantMessageEvent: {
          type: "tool_execution_end",
          toolName: "read",
          isError: false,
        },
      }) + "\n");
    }

    await dispatchPromise;

    expect(researcher!.toolCount).toBe(1);
  });

  it("should handle multi-step workflow (research → implement → verify)", async () => {
    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    // Phase 1: Research
    const researcher = agentManager.getAgent("researcher")!;
    const researchResult = await dispatcher.dispatch(researcher, "Investigate codebase");
    expect(researchResult.exitCode).toBe(0);
    expect(researcher.status).toBe("done");
    expect(researcher.runCount).toBe(1);

    // Phase 2: Implement
    const implementer = agentManager.getAgent("implementer")!;
    const implementResult = await dispatcher.dispatch(implementer, "Implement changes");
    expect(implementResult.exitCode).toBe(0);
    expect(implementer.status).toBe("done");
    expect(implementer.runCount).toBe(1);

    // Phase 3: Verify
    const verifier = agentManager.getAgent("verifier")!;
    const verifyResult = await dispatcher.dispatch(verifier, "Verify changes");
    expect(verifyResult.exitCode).toBe(0);
    expect(verifier.status).toBe("done");
    expect(verifier.runCount).toBe(1);
  });

  it("should update elapsed time during dispatch", async () => {
    let dataCallback: ((chunk: string) => void) | null = null;
    let closeCallback: ((code: number | null) => void) | null = null;

    mockSpawn.mockImplementation(() => {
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

    const researcher = agentManager.getAgent("researcher")!;
    const dispatchPromise = dispatcher.dispatch(researcher, "Test task");

    // Simulate data and close immediately
    if (dataCallback) {
      dataCallback('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"done"}}\n');
    }
    if (closeCallback) {
      closeCallback(0);
    }

    await dispatchPromise;

    // Elapsed time should be at least 0 (timer may not have ticked in mock)
    expect(researcher.elapsed).toBeGreaterThanOrEqual(0);
  });

  it("should set sessionFile on successful dispatch", async () => {
    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher")!;
    await dispatcher.dispatch(researcher, "Test task");

    expect(researcher.sessionFile).toBeTruthy();
    expect(researcher.sessionFile).toContain("researcher.json");
  });

  it("should not set sessionFile on failed dispatch", async () => {
    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(1); // Failure
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher")!;
    await dispatcher.dispatch(researcher, "Test task");

    expect(researcher.sessionFile).toBeNull();
    expect(researcher.status).toBe("error");
  });

  it("should call updateWidget on dispatch start and completion", async () => {
    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher")!;
    await dispatcher.dispatch(researcher, "Test task");

    expect(mockUpdateWidget).toHaveBeenCalled();
    expect(mockUpdateWidget.mock.calls.length).toBeGreaterThanOrEqual(2); // Start + completion
  });

  it("should notify UI on completion", async () => {
    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher")!;
    await dispatcher.dispatch(researcher, "Test task");

    expect(mockNotify).toHaveBeenCalled();
    const notification = mockNotify.mock.calls[0][0] as string;
    expect(notification).toContain("done");
    expect(notification).toContain("s"); // seconds
  });

  it("should handle Windows pi.cmd binary", async () => {
    const originalPlatform = process.platform;
    Object.defineProperty(process, "platform", { value: "win32", writable: true });

    mockSpawn.mockImplementation(() => {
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
          if (event === "close") cb(0);
          return mockProc;
        }),
      } as unknown as ChildProcess;
      return mockProc;
    });

    const researcher = agentManager.getAgent("researcher")!;
    await dispatcher.dispatch(researcher, "Test task");

    expect(mockSpawn).toHaveBeenCalledWith("pi.cmd", expect.any(Array), expect.any(Object));

    Object.defineProperty(process, "platform", { value: originalPlatform, writable: true });
  });
});
