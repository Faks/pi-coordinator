import { describe, expect, it } from "vitest";
import { AgentRole } from "../src/enums/agent-role.js";
import { AgentStatus } from "../src/enums/agent-status.js";

describe("enums", () => {
  describe("AgentRole", () => {
    it("should have all three roles", () => {
      expect(AgentRole.RESEARCHER).toBe("researcher");
      expect(AgentRole.IMPLEMENTER).toBe("implementer");
      expect(AgentRole.VERIFIER).toBe("verifier");
    });

    it("should have exactly 3 roles", () => {
      const roles = Object.values(AgentRole).filter((v) => typeof v === "string");
      expect(roles).toHaveLength(3);
    });
  });

  describe("AgentStatus", () => {
    it("should have all four statuses", () => {
      expect(AgentStatus.IDLE).toBe("idle");
      expect(AgentStatus.RUNNING).toBe("running");
      expect(AgentStatus.DONE).toBe("done");
      expect(AgentStatus.ERROR).toBe("error");
    });

    it("should have exactly 4 statuses", () => {
      const statuses = Object.values(AgentStatus).filter((v) => typeof v === "string");
      expect(statuses).toHaveLength(4);
    });
  });
});
