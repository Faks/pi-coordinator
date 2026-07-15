import { describe, expect, it } from "vitest";
import { coordinatorSystemPrompt } from "../src/prompts/coordinator.js";
import { RESEARCHER_PROMPT } from "../src/prompts/researcher.js";
import { IMPLEMENTER_PROMPT } from "../src/prompts/implementer.js";
import { VERIFIER_PROMPT } from "../src/prompts/verifier.js";

describe("prompts", () => {
  describe("coordinatorSystemPrompt", () => {
    it("should return a non-empty string", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt.length).toBeGreaterThan(0);
    });

    it("should include scratchpad directory", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("/tmp/scratchpad");
    });

    it("should include member names", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("Researcher, Implementer");
    });

    it("should include catalog", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("catalog");
    });

    it("should include four phases", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("Phase 1");
      expect(prompt).toContain("Phase 2");
      expect(prompt).toContain("Phase 3");
      expect(prompt).toContain("Phase 4");
    });

    it("should include research phase", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("### Phase 1 — Research");
    });

    it("should include synthesis phase", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("### Phase 2 — Synthesis");
    });

    it("should include implementation phase", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("### Phase 3 — Implementation");
    });

    it("should include verification phase", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("### Phase 4 — Verification");
    });

    it("should include banned phrase warning", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("BANNED PHRASE");
      expect(prompt).toContain("based on your findings");
    });

    it("should include scratchpad naming conventions", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("research-<topic>.md");
      expect(prompt).toContain("spec-<topic>.md");
      expect(prompt).toContain("verify-<topic>.md");
    });

    it("should include rules section", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("## Rules");
    });

    it("should include agents section", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("## Agents");
    });

    it("should include coordinator identity", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("You are a coordinator");
    });

    it("should include no direct access warning", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("NO direct access");
    });

    it("should include dispatch_agent requirement", () => {
      const prompt = coordinatorSystemPrompt("/tmp/scratchpad", "Researcher, Implementer", "catalog");
      expect(prompt).toContain("dispatch_agent");
    });
  });

  describe("RESEARCHER_PROMPT", () => {
    it("should be a non-empty string", () => {
      expect(RESEARCHER_PROMPT.length).toBeGreaterThan(0);
    });

    it("should mention read-only access", () => {
      expect(RESEARCHER_PROMPT).toContain("READ-ONLY");
    });

    it("should mention scratchpad", () => {
      expect(RESEARCHER_PROMPT).toContain("scratchpad");
    });

    it("should mention writing findings", () => {
      expect(RESEARCHER_PROMPT).toContain("findings");
    });
  });

  describe("IMPLEMENTER_PROMPT", () => {
    it("should be a non-empty string", () => {
      expect(IMPLEMENTER_PROMPT.length).toBeGreaterThan(0);
    });

    it("should mention following specs", () => {
      expect(IMPLEMENTER_PROMPT).toContain("spec");
    });

    it("should mention not improvising", () => {
      expect(IMPLEMENTER_PROMPT).toContain("Do not improvise");
    });

    it("should mention writing summary", () => {
      expect(IMPLEMENTER_PROMPT).toContain("summary");
    });
  });

  describe("VERIFIER_PROMPT", () => {
    it("should be a non-empty string", () => {
      expect(VERIFIER_PROMPT.length).toBeGreaterThan(0);
    });

    it("should mention verification", () => {
      expect(VERIFIER_PROMPT).toContain("verify");
    });

    it("should mention skepticism", () => {
      expect(VERIFIER_PROMPT).toContain("skepticism");
    });

    it("should mention not being the implementer", () => {
      expect(VERIFIER_PROMPT).toContain("NOT the implementer");
    });

    it("should mention proving code works", () => {
      expect(VERIFIER_PROMPT).toContain("PROVING");
    });
  });
});
