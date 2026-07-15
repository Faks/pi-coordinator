import { vi } from "vitest";
import type { AgentDef, AgentState } from "../src/interfaces/agent.js";
import type { AgentStatus } from "../src/enums/agent-status.js";
import type { AgentRole } from "../src/enums/agent-role.js";
import type { ModelConfigManager } from "../src/managers/model-config-manager.js";

/**
 * Create a mock AgentDef for testing.
 */
export const createMockAgentDef = (
  overrides: Partial<AgentDef> = {},
): AgentDef => ({
  name: (overrides.name ?? AgentRole.RESEARCHER) as AgentRole,
  description: overrides.description ?? "Test agent",
  tools: overrides.tools ?? "read,write,grep,find,ls",
  systemPrompt: overrides.systemPrompt ?? "You are a test agent.",
});

/**
 * Create a mock AgentState for testing.
 */
export const createMockAgentState = (
  overrides: Partial<AgentState> = {},
): AgentState => ({
  def: overrides.def ?? createMockAgentDef(),
  status: (overrides.status ?? "idle") as AgentStatus,
  task: overrides.task ?? "",
  toolCount: overrides.toolCount ?? 0,
  elapsed: overrides.elapsed ?? 0,
  lastWork: overrides.lastWork ?? "",
  sessionFile: overrides.sessionFile ?? null,
  runCount: overrides.runCount ?? 0,
});

/**
 * Create a mock Pi context for testing.
 */
export const createMockCtx = () => ({
  cwd: "/tmp/test-coordinator",
  hasUI: true,
  ui: {
    setWidget: vi.fn(),
    setStatus: vi.fn(),
    notify: vi.fn(),
    requestRender: vi.fn(),
    theme: {
      fg: vi.fn((color: string, text: string) => text),
      bold: vi.fn((text: string) => text),
    },
  },
  modelRegistry: {
    find: vi.fn().mockReturnValue({ id: "test-model" }),
  },
});

/**
 * Create a mock Pi extension API for testing.
 */
export const createMockPi = () => ({
  on: vi.fn(),
  registerTool: vi.fn(),
  registerCommand: vi.fn(),
  setActiveTools: vi.fn(),
  setModel: vi.fn(),
});

/**
 * Create a mock widget factory for testing.
 */
export const createMockWidgetFactory = () => ({
  render: vi.fn().mockReturnValue(["mock widget"]),
  invalidate: vi.fn(),
});

/**
 * Create a mock TmuxLogger for testing.
 */
export const createMockTmuxLogger = () => ({
  log: vi.fn(),
});

/**
 * Create a mock agent manager for testing.
 */
export const createMockAgentManager = (
  overrides: Partial<Record<string, AgentState>> = {},
) => {
  const states = new Map<string, AgentState>();
  for (const [key, state] of Object.entries(overrides)) {
    states.set(key, state);
  }
  return {
    states,
    size: states.size,
    getAgent: vi.fn((name: string) => states.get(name)),
    getMemberNames: vi.fn(() => Array.from(states.values()).map((s) => s.def.name)),
    getCatalogString: vi.fn(() => "mock catalog"),
  };
};

/**
 * Create a mock ModelConfigManager for testing.
 */
export const createMockModelConfigManager = () => ({
  getModel: vi.fn((role: string) => "kilo/google/gemini-2.5-flash-lite:free"),
  getPrompt: vi.fn((role: string) => `You are a ${role} agent.`),
  setModel: vi.fn(),
  setPrompt: vi.fn(),
  getAllModels: vi.fn(() => ({
    researcher: "kilo/google/gemini-2.5-flash-lite:free",
    implementer: "kilo/google/gemini-2.5-flash-lite:free",
    verifier: "kilo/google/gemini-2.5-flash-lite:free",
  })),
  getAllPrompts: vi.fn(() => ({
    researcher: "You are a researcher agent.",
    implementer: "You are an implementer agent.",
    verifier: "You are a verifier agent.",
  })),
  getProjectModelConfig: vi.fn(() => ({})),
  getGlobalModelConfig: vi.fn(() => ({})),
  resetProjectModel: vi.fn(),
  resetGlobalModel: vi.fn(),
});
