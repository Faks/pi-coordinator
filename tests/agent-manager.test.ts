import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { AgentManager } from "../src/managers/agent-manager.js";
import { AgentRole } from "../src/enums/agent-role.js";
import {
  RESEARCHER_TOOLS,
  IMPLEMENTER_TOOLS,
  VERIFIER_TOOLS,
} from "../src/constants.js";

// Mock node:fs entirely to avoid ESM namespace restrictions
vi.mock("node:fs", () => ({
  existsSync: vi.fn(),
  mkdirSync: vi.fn(),
}));

// Import after mocking
const { existsSync, mkdirSync } = await import("node:fs");

describe("managers/agent-manager.ts", () => {
  let manager: AgentManager;

  beforeEach(() => {
    vi.clearAllMocks();
    manager = new AgentManager();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("constructor", () => {
    it("should initialize with empty agents map", () => {
      expect(manager.size).toBe(0);
    });
  });

  describe("initialize", () => {
    it("should create session directory if it does not exist", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);

      manager.initialize({
        sessionDir: "/tmp/test-session-12345",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      expect(mkdirSync).toHaveBeenCalledWith("/tmp/test-session-12345", { recursive: true });
    });

    it("should not create directory if it already exists", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(true);

      manager.initialize({
        sessionDir: "/tmp/existing-session",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      expect(mkdirSync).not.toHaveBeenCalled();
    });

    it("should initialize three agents: researcher, implementer, verifier", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);

      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      expect(manager.size).toBe(3);
    });

    it("should set all agents to idle status", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);

      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      const researcher = manager.getAgent("researcher");
      const implementer = manager.getAgent("implementer");
      const verifier = manager.getAgent("verifier");

      expect(researcher?.status).toBe("idle");
      expect(implementer?.status).toBe("idle");
      expect(verifier?.status).toBe("idle");
    });

    it("should clear existing agents on re-initialization", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);

      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      expect(manager.size).toBe(3);
    });
  });

  describe("getAgent", () => {
    beforeEach(() => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);
      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });
    });

    it("should return researcher agent", () => {
      const agent = manager.getAgent("researcher");
      expect(agent).toBeDefined();
      expect(agent?.def.name).toBe(AgentRole.RESEARCHER);
    });

    it("should return implementer agent", () => {
      const agent = manager.getAgent("implementer");
      expect(agent).toBeDefined();
      expect(agent?.def.name).toBe(AgentRole.IMPLEMENTER);
    });

    it("should return verifier agent", () => {
      const agent = manager.getAgent("verifier");
      expect(agent).toBeDefined();
      expect(agent?.def.name).toBe(AgentRole.VERIFIER);
    });

    it("should be case-insensitive", () => {
      const a1 = manager.getAgent("RESEARCHER");
      const a2 = manager.getAgent("Researcher");
      const a3 = manager.getAgent("researcher");

      expect(a1).toBeDefined();
      expect(a2).toBeDefined();
      expect(a3).toBeDefined();
    });

    it("should return undefined for unknown agent", () => {
      const agent = manager.getAgent("unknown-agent");
      expect(agent).toBeUndefined();
    });
  });

  describe("getMemberNames", () => {
    beforeEach(() => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);
      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });
    });

    it("should return display names of all agents", () => {
      const names = manager.getMemberNames();
      expect(names).toContain("Researcher");
      expect(names).toContain("Implementer");
      expect(names).toContain("Verifier");
    });

    it("should return exactly three names", () => {
      const names = manager.getMemberNames();
      expect(names).toHaveLength(3);
    });
  });

  describe("getCatalogString", () => {
    beforeEach(() => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);
      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });
    });

    it("should return a non-empty string", () => {
      const catalog = manager.getCatalogString();
      expect(catalog).toBeDefined();
      expect(catalog.length).toBeGreaterThan(0);
    });

    it("should contain all agent names", () => {
      const catalog = manager.getCatalogString();
      expect(catalog).toContain("Researcher");
      expect(catalog).toContain("Implementer");
      expect(catalog).toContain("Verifier");
    });

    it("should contain agent descriptions", () => {
      const catalog = manager.getCatalogString();
      expect(catalog).toContain("codebase investigator");
      expect(catalog).toContain("Code writer");
      expect(catalog).toContain("Quality gate");
    });

    it("should contain tool lists", () => {
      const catalog = manager.getCatalogString();
      expect(catalog).toContain(RESEARCHER_TOOLS);
      expect(catalog).toContain(IMPLEMENTER_TOOLS);
      expect(catalog).toContain(VERIFIER_TOOLS);
    });

    it("should separate agents with double newlines", () => {
      const catalog = manager.getCatalogString();
      const sections = catalog.split("\n\n");
      expect(sections.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("states getter", () => {
    it("should return the internal agents map", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);
      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      const states = manager.states;
      expect(states).toBeInstanceOf(Map);
      expect(states.size).toBe(3);
    });
  });

  describe("size getter", () => {
    it("should return the number of agents", () => {
      (existsSync as ReturnType<typeof vi.fn>).mockReturnValue(false);
      manager.initialize({
        sessionDir: "/tmp/test-sessions",
        ctx: {
          model: null,
          ui: {
            notify: vi.fn(),
            setActiveTools: vi.fn(),
          },
        },
        updateWidget: vi.fn(),
      });

      expect(manager.size).toBe(3);
    });
  });
});
