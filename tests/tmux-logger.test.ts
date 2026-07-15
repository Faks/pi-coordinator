import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

// Top-level mocks — Vitest hoists these before any imports
const mockWriteFileSync = vi.fn();
const mockAppendFileSync = vi.fn();
const mockSpawn = vi.fn();
const mockTmpdir = vi.fn(() => "/tmp");

vi.mock("node:fs", () => ({
  writeFileSync: mockWriteFileSync,
  appendFileSync: mockAppendFileSync,
}));
vi.mock("node:child_process", () => ({
  spawn: mockSpawn,
}));
vi.mock("node:os", () => ({
  tmpdir: mockTmpdir,
}));

describe("utils/tmux-logger.ts", () => {
  const originalTmux = process.env.TMUX;

  beforeEach(() => {
    vi.clearAllMocks();
    if (originalTmux !== undefined) {
      process.env.TMUX = originalTmux;
    } else {
      delete process.env.TMUX;
    }
  });

  afterEach(() => {
    if (originalTmux !== undefined) {
      process.env.TMUX = originalTmux;
    } else {
      delete process.env.TMUX;
    }
  });

  it("should not initialize without TMUX env", async () => {
    delete process.env.TMUX;
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    new TmuxLogger("/tmp/test");
    expect(mockWriteFileSync).not.toHaveBeenCalled();
  });

  it("should not log when logFile is null (early return)", async () => {
    delete process.env.TMUX;
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    const logger = new TmuxLogger("/tmp/test");
    // logFile is null because TMUX was not set during init
    logger.log("researcher", "test line");
    expect(mockAppendFileSync).not.toHaveBeenCalled();
  });

  it("should initialize with TMUX env", async () => {
    process.env.TMUX = "true";
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    new TmuxLogger("/tmp/test");
    expect(mockWriteFileSync).toHaveBeenCalled();
  });

  it("should write to tmux log file", async () => {
    process.env.TMUX = "true";
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    const logger = new TmuxLogger("/tmp/test");
    logger.log("researcher", "test line");
    expect(mockAppendFileSync).toHaveBeenCalled();
  });

  it("should format log lines with agent name", async () => {
    process.env.TMUX = "true";
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    const logger = new TmuxLogger("/tmp/test");
    logger.log("researcher", "test line");
    const callArgs = mockAppendFileSync.mock.calls[0];
    expect(callArgs[1]).toContain("[researcher]");
    expect(callArgs[1]).toContain("test line");
  });

  it("should handle append errors gracefully", async () => {
    mockAppendFileSync.mockImplementation(() => {
      throw new Error("disk full");
    });
    process.env.TMUX = "true";
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    const logger = new TmuxLogger("/tmp/test");
    expect(() => logger.log("researcher", "test")).not.toThrow();
  });

  it("should use tmpdir for log file path", async () => {
    process.env.TMUX = "true";
    mockTmpdir.mockReturnValue("/tmp/custom");
    vi.resetModules();
    const { TmuxLogger } = await import("../src/utils/tmux-logger.js");
    new TmuxLogger("/tmp/test");
    expect(mockWriteFileSync).toHaveBeenCalledWith(
      expect.stringMatching(/\/tmp\/custom\/pi-agents-\d+\.log/),
      "",
    );
  });
});
