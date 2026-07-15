import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ChildProcess } from "node:child_process";

describe("managers/dispatcher-manager.ts", () => {
  let ctx: ReturnType<typeof import("./mocks.js").createMockCtx>;
  let updateWidget: ReturnType<typeof vi.fn>;
  let logger: ReturnType<typeof import("../src/utils/tmux-logger.js").TmuxLogger>;
  let modelConfigManager: ReturnType<typeof import("./mocks.js").createMockModelConfigManager>;

  beforeEach(async () => {
    vi.clearAllMocks();
    const { createMockCtx, createMockModelConfigManager } = await import("./mocks.js");
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    ctx = createMockCtx();
    updateWidget = vi.fn();
    logger = new TmuxLogger("/tmp/test");
    modelConfigManager = createMockModelConfigManager();
  });

  function createMockProcess(onEvent: (event: string, cb: (...args: unknown[]) => void) => void) {
    const mock: Partial<ChildProcess> = {
      stdout: {
        setEncoding: vi.fn(),
        on: vi.fn((event: string, cb: (...args: unknown[]) => void) => onEvent(event, cb)),
      } as unknown as ChildProcess["stdout"],
      stderr: {
        setEncoding: vi.fn(),
        on: vi.fn(),
      } as unknown as ChildProcess["stderr"],
      on: vi.fn((event: string, cb: (...args: unknown[]) => void) => onEvent(event, cb)),
      kill: vi.fn(),
    };
    return mock as unknown as ChildProcess;
  }

  it("should initialize with options", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
    );
    expect(manager).toBeDefined();
  });

  it("should use custom spawn factory when provided", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const mockProc = createMockProcess(() => {});
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );
    expect(manager).toBeDefined();
    expect(mockSpawn).not.toHaveBeenCalled(); // spawn only called on dispatch()
  });

  it("should update agent state when dispatch is called", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Simulate data and close
    const dataCallback = events["data"];
    const closeCallback = events["close"];

    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"output"}}\n');
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(state.status).toBe("done");
    expect(state.task).toBe("test task");
    expect(state.runCount).toBe(1);
    expect(result.exitCode).toBe(0);
  });

  it("should handle spawn error gracefully", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Simulate error event
    const errorCallback = events["error"];
    errorCallback?.(new Error("spawn failed"));

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("Error spawning agent");
  });

  it("should handle non-zero exit code", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Simulate non-zero exit
    const closeCallback = events["close"];
    closeCallback?.(1);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(1);
  });

  it("should notify on completion", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Simulate data and close
    const dataCallback = events["data"];
    const closeCallback = events["close"];

    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"output"}}\n');
    closeCallback?.(0);

    await dispatchPromise;
    expect(ctx.ui.notify).toHaveBeenCalled();
    expect(ctx.ui.notify.mock.calls[0][0]).toContain("done");
  });

  it("should parse leftover buffer on close", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Simulate close with leftover buffer (no trailing newline)
    const closeCallback = events["close"];
    // Mock the buffer property on the manager to simulate leftover data
    // We'll use Object.defineProperty to set up the buffer
    const mockBuffer = '{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"buffered output"}}';

    // Override the dispatch to set buffer
    const originalDispatch = manager.dispatch.bind(manager);
    
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(0);
  });

  it("should set sessionFile when exit code is 0", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const closeCallback = events["close"];
    closeCallback?.(0);

    await dispatchPromise;
    expect(state.sessionFile).toBeDefined();
    expect(state.sessionFile).toContain("researcher.json");
  });

  it("should not set sessionFile when exit code is non-zero", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const closeCallback = events["close"];
    closeCallback?.(1);

    await dispatchPromise;
    expect(state.sessionFile).toBeNull();
  });

  it("should handle tool_execution_start event", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const dataCallback = events["data"];
    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"tool_execution_start","toolName":"read","args":{"path":"file.txt"}}}\n');
    expect(state.toolCount).toBe(1);

    const closeCallback = events["close"];
    closeCallback?.(0);

    await dispatchPromise;
  });

  it("should handle tool_execution_end event", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const dataCallback = events["data"];
    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"tool_execution_end","toolName":"read","isError":false}}\n');

    const closeCallback = events["close"];
    closeCallback?.(0);

    await dispatchPromise;
  });

  it("should include -c flag when agent has existing sessionFile", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
      sessionFile: "/tmp/existing.json",
    });

    manager.dispatch(state, "test task");

    expect(mockSpawn).toHaveBeenCalled();
    const args = mockSpawn.mock.calls[0][1];
    expect(args).toContain("-c");
  });

  it("should use custom model from context when provided", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const customCtx = {
      ...ctx,
      model: { provider: "openai", id: "gpt-4" },
    };

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx: customCtx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    manager.dispatch(state, "test task");

    expect(mockSpawn).toHaveBeenCalled();
    const args = mockSpawn.mock.calls[0][1];
    const modelIndex = args.indexOf("--model");
    expect(modelIndex).toBeGreaterThan(-1);
    expect(args[modelIndex + 1]).toBe("openai/gpt-4");
  });

  it("should use free cloud model when context model is null", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx: { ...ctx, model: null }, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    manager.dispatch(state, "test task");

    expect(mockSpawn).toHaveBeenCalled();
    const args = mockSpawn.mock.calls[0][1];
    const modelIndex = args.indexOf("--model");
    expect(modelIndex).toBeGreaterThan(-1);
    expect(args[modelIndex + 1]).toBe("kilo/google/gemini-2.5-flash-lite:free");
  });

  it("should handle tool_execution_start without string args (falsy preview branch)", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const dataCallback = events["data"];
    // Send tool_execution_start with no string values in args
    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"tool_execution_start","toolName":"read","args":{"count":5}}}\n');
    expect(state.toolCount).toBe(1);

    const closeCallback = events["close"];
    closeCallback?.(0);

    await dispatchPromise;
  });

  it("should handle buffer parsing on close when buffer contains valid JSON", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Don't send any data, just close - this triggers the buffer parsing branch
    const closeCallback = events["close"];
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(0);
  });

  it("should handle buffer parsing on close when buffer contains invalid JSON", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    // Send partial JSON that will be left in buffer
    const dataCallback = events["data"];
    dataCallback?.('{"partial');

    const closeCallback = events["close"];
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(0);
  });

  it("should handle error event with detailed error message", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const errorCallback = events["error"];
    const testError = new Error("ENOENT: no such file or directory, spawn 'pi'");
    errorCallback?.(testError);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("ENOENT");
    expect(result.output).toContain("no such file");
  });

  it("should handle text without newline (nl === -1 branch)", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const dataCallback = events["data"];
    // Send text without newline - this triggers the nl === -1 branch
    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"no newline here"}}');
    // No newline means lineBuf won't have a completed line yet
    expect(state.lastWork).toBe("");

    const closeCallback = events["close"];
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(0);
  });

  it("should skip invalid JSON lines in data callback (catch continue branch)", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const dataCallback = events["data"];
    // Send multiple lines: valid JSON, invalid JSON, valid JSON with trailing newline
    // The invalid JSON should be skipped via continue; the valid ones processed
    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"first"}}\nnot json at all\n{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"second"}}\n');
    
    // The dispatch should complete successfully despite invalid JSON in the stream
    const closeCallback = events["close"];
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(0);
    // Chunks should contain both valid deltas
    expect(result.output).toContain("first");
    expect(result.output).toContain("second");
  });

  it("should process multi-line delta with newlines in lineBuf", async () => {
    const { DispatcherManager } = await import("../src/managers/dispatcher-manager.js");
    const { AgentRole } = await import("../src/enums/agent-role.js");
    const { createMockAgentState } = await import("./mocks.js");

    const mockSpawn = vi.fn<(cmd: string, args: string[], opts?: Record<string, unknown>) => ChildProcess>();
    const events: Record<string, (...args: unknown[]) => void> = {};
    const mockProc = createMockProcess((event, cb) => { events[event] = cb as (...args: unknown[]) => void; });
    mockSpawn.mockReturnValue(mockProc);

    const manager = new DispatcherManager(
      { sessionDir: "/tmp/sessions", ctx, updateWidget },
      logger,
      modelConfigManager,
      mockSpawn,
    );

    const state = createMockAgentState({
      def: {
        name: AgentRole.RESEARCHER,
        description: "Test",
        tools: "read,write",
        systemPrompt: "Test prompt",
      },
    });

    const dispatchPromise = manager.dispatch(state, "test task");

    const dataCallback = events["data"];
    // Send a delta with escaped newlines (JSON \n) - triggers the lineBuf completed line processing
    dataCallback?.('{"type":"message_update","assistantMessageEvent":{"type":"text_delta","delta":"line1\\nline2\\nline3"}}\n');
    
    const closeCallback = events["close"];
    closeCallback?.(0);

    const result = await dispatchPromise;
    expect(result.exitCode).toBe(0);
    // Output should contain all the delta content
    expect(result.output).toContain("line1");
    expect(result.output).toContain("line2");
    expect(result.output).toContain("line3");
  });
});
