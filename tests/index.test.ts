import { describe, expect, it, vi, beforeEach } from "vitest";
import { createMockPi, createMockCtx } from "./mocks.js";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import * as fs from "node:fs";

vi.mock("node:fs", () => ({
  writeFileSync: vi.fn(),
  existsSync: vi.fn(() => false),
  readdirSync: vi.fn(() => []),
  mkdirSync: vi.fn(),
  homedir: vi.fn(() => "/tmp/test-home"),
}));

describe("index.ts", () => {
  let mockPi: ReturnType<typeof createMockPi>;
  let mockCtx: ReturnType<typeof createMockCtx>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockPi = createMockPi();
    mockCtx = createMockCtx();
  });

  it("should export a default function", async () => {
    const extension = await import("../src/index.js");
    expect(extension.default).toBeDefined();
    expect(typeof extension.default).toBe("function");
  });

  it("should register dispatch_agent tool when called", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    expect(mockPi.registerTool).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "dispatch_agent",
      }),
    );
  });

  it("should register before_agent_start event handler", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    expect(mockPi.on).toHaveBeenCalledWith(
      "before_agent_start",
      expect.any(Function),
    );
  });

  it("should register session_start event handler", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    expect(mockPi.on).toHaveBeenCalledWith(
      "session_start",
      expect.any(Function),
    );
  });

  it("should set active tools to dispatch_agent", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    // Call session_start handler
    const sessionStartHandler = (mockPi.on as ReturnType<typeof vi.fn>).mock
      .calls.find((call) => call[0] === "session_start")?.[1] as Function;
    if (sessionStartHandler) {
      await sessionStartHandler({}, mockCtx);
    }
    expect(mockPi.setActiveTools).toHaveBeenCalledWith(["dispatch_agent"]);
  });

  it("should set widget status", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const sessionStartHandler = (mockPi.on as ReturnType<typeof vi.fn>).mock
      .calls.find((call) => call[0] === "session_start")?.[1] as Function;
    if (sessionStartHandler) {
      await sessionStartHandler({}, mockCtx);
    }
    expect(mockCtx.ui.setStatus).toHaveBeenCalledWith(
      "agent-team",
      expect.stringContaining("Coordinator"),
    );
  });

  it("should notify about coordinator mode", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const sessionStartHandler = (mockPi.on as ReturnType<typeof vi.fn>).mock
      .calls.find((call) => call[0] === "session_start")?.[1] as Function;
    if (sessionStartHandler) {
      await sessionStartHandler({}, mockCtx);
    }
    // Notify is called with a multiline string containing "Coordinator mode active" and "info"
    expect(mockCtx.ui.notify).toHaveBeenCalledWith(
      "Coordinator mode active — Researcher, Implementer, Verifier\n\ninfo",
    );
  });

  it("should create scratchpad README", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const sessionStartHandler = (mockPi.on as ReturnType<typeof vi.fn>).mock
      .calls.find((call) => call[0] === "session_start")?.[1] as Function;
    if (sessionStartHandler) {
      await sessionStartHandler({}, mockCtx);
    }
    // Should have written README to scratchpad
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      expect.stringContaining("README.md"),
      expect.stringContaining("Coordinator Scratchpad"),
    );
  });

  it("should register tool with correct name", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const tool = (mockPi.registerTool as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Record<string, unknown>;
    expect(tool.name).toBe("dispatch_agent");
  });

  it("should register tool with correct label", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const tool = (mockPi.registerTool as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Record<string, unknown>;
    expect(tool.label).toBe("Dispatch Agent");
  });

  it("should register tool with parameters", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const tool = (mockPi.registerTool as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Record<string, unknown>;
    expect(tool.parameters).toBeDefined();
  });

  it("should register tool with execute function", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const tool = (mockPi.registerTool as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Record<string, unknown>;
    expect(tool.execute).toBeDefined();
    expect(typeof tool.execute).toBe("function");
  });

  it("should register tool with renderCall function", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const tool = (mockPi.registerTool as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Record<string, unknown>;
    expect(tool.renderCall).toBeDefined();
    expect(typeof tool.renderCall).toBe("function");
  });

  it("should register tool with renderResult function", async () => {
    const extension = await import("../src/index.js");
    extension.default(mockPi as unknown as ExtensionAPI);
    const tool = (mockPi.registerTool as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Record<string, unknown>;
    expect(tool.renderResult).toBeDefined();
    expect(typeof tool.renderResult).toBe("function");
  });
});
