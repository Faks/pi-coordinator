import { describe, expect, it, vi, beforeEach } from "vitest";
import { WidgetManager } from "../src/managers/widget-manager.js";
import { createMockAgentState } from "./mocks.js";
import { AgentStatus } from "../src/enums/agent-status.js";
import { AgentRole } from "../src/enums/agent-role.js";

describe("managers/widget-manager.ts", () => {
  let manager: WidgetManager;
  let getStates: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    getStates = vi.fn().mockReturnValue(new Map());
    manager = new WidgetManager(getStates);
  });

  describe("createFactory", () => {
    it("should create a factory function", () => {
      const factory = manager.createFactory();
      expect(typeof factory).toBe("function");
    });

    it("should return an object with render and invalidate methods", () => {
      const factory = manager.createFactory();
      const widget = factory(null, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      expect(typeof widget.render).toBe("function");
      expect(typeof widget.invalidate).toBe("function");
    });

    it("should render empty state message when no agents", () => {
      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output).toBeDefined();
    });

    it("should render agent cards when agents exist", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.IDLE,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output).toBeDefined();
      expect(output.length).toBeGreaterThan(0);
    });

    it("should call theme.fg for rendering", () => {
      const themeFg = vi.fn((color: string, text: string) => text);
      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: themeFg,
        bold: vi.fn((text: string) => text),
      });
      widget.render(80);
      expect(themeFg).toHaveBeenCalled();
    });

    it("should call theme.bold for agent names", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.IDLE,
      }));
      getStates.mockReturnValue(states);

      const themeBold = vi.fn((text: string) => text);
      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: themeBold,
      });
      widget.render(80);
      expect(themeBold).toHaveBeenCalled();
    });
  });

  describe("invalidate", () => {
    it("should call invalidate callback if set", () => {
      const invalidateCb = vi.fn();
      const factory = manager.createFactory();
      const widget = factory(
        { requestRender: invalidateCb },
        {
          fg: vi.fn((color: string, text: string) => text),
          bold: vi.fn((text: string) => text),
        },
      );
      manager.invalidate();
      expect(invalidateCb).toHaveBeenCalled();
    });

    it("should not throw if no invalidate callback", () => {
      expect(() => manager.invalidate()).not.toThrow();
    });
  });

  describe("tick", () => {
    it("should increment frame counter", () => {
      const initialFrame = (manager as any).frame;
      manager.tick();
      expect((manager as any).frame).toBe(initialFrame + 1);
    });

    it("should increment multiple times", () => {
      manager.tick();
      manager.tick();
      manager.tick();
      expect((manager as any).frame).toBe(3);
    });
  });

  describe("rendering", () => {
    it("should render idle agent with circle icon", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.IDLE,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.join("")).toContain("○");
    });

    it("should render running agent with filled circle icon", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.RUNNING,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.join("")).toContain("●");
    });

    it("should render done agent with check icon", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.DONE,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.join("")).toContain("✓");
    });

    it("should render error agent with cross icon", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.ERROR,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.join("")).toContain("✗");
    });

    it("should render elapsed time for non-idle agents", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.RUNNING,
        elapsed: 5000,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.join("")).toContain("5s");
    });

    it("should not render elapsed time for idle agents", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.IDLE,
        elapsed: 5000,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.join("")).not.toContain("5s");
    });

    it("should render animated dots for running agents", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.RUNNING,
      }));
      getStates.mockReturnValue(states);

      let dotCallCount = 0;
      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => {
          if (text === "·") dotCallCount++;
          return text;
        }),
        bold: vi.fn((text: string) => text),
      });
      widget.render(80);
      expect(dotCallCount).toBeGreaterThan(0);
    });

    it("should render static dots for idle agents", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: {
          name: AgentRole.RESEARCHER,
          description: "Test",
          tools: "read,write",
          systemPrompt: "Test",
        },
        status: AgentStatus.IDLE,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      // Idle agents should have static dots, not animated
      expect(output.join("")).toContain("···");
    });
  });

  describe("invalidate", () => {
    it("should have an invalidate method that does not throw", () => {
      const factory = manager.createFactory();
      const widget = factory(null, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      // Trigger render first to initialize text
      widget.render(80);
      // invalidate should not throw
      expect(() => widget.invalidate()).not.toThrow();
    });
  });

  describe("grid layout with multiple agents", () => {
    it("should pad rows when agents exceed columns", () => {
      const states = new Map<string, typeof createMockAgentState>();
      // Add 4 agents (more than WIDGET_COLUMNS which is typically 2)
      states.set("researcher", createMockAgentState({
        def: { name: AgentRole.RESEARCHER, description: "Test", tools: "read", systemPrompt: "Test" },
        status: AgentStatus.IDLE,
      }));
      states.set("implementer", createMockAgentState({
        def: { name: AgentRole.IMPLEMENTER, description: "Test", tools: "write", systemPrompt: "Test" },
        status: AgentStatus.IDLE,
      }));
      states.set("verifier", createMockAgentState({
        def: { name: AgentRole.VERIFIER, description: "Test", tools: "exec", systemPrompt: "Test" },
        status: AgentStatus.IDLE,
      }));
      states.set("coordinator", createMockAgentState({
        def: { name: "coordinator", description: "Test", tools: "read,write", systemPrompt: "Test" },
        status: AgentStatus.IDLE,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      // Should have multiple rows due to padding
      expect(output.length).toBeGreaterThan(1);
    });

    it("should handle single agent in multi-column layout", () => {
      const states = new Map<string, typeof createMockAgentState>();
      states.set("researcher", createMockAgentState({
        def: { name: AgentRole.RESEARCHER, description: "Test", tools: "read", systemPrompt: "Test" },
        status: AgentStatus.RUNNING,
      }));
      getStates.mockReturnValue(states);

      const factory = manager.createFactory();
      const widget = factory(80, {
        fg: vi.fn((color: string, text: string) => text),
        bold: vi.fn((text: string) => text),
      });
      const output = widget.render(80);
      expect(output.length).toBeGreaterThan(0);
    });
  });
});
