import { describe, expect, it, vi } from "vitest";
import {
  displayName,
  truncate,
  formatElapsed,
  formatOutput,
  formatExpandedOutput,
  getStatusColor,
  getStatusIcon,
  renderAnimatedDots,
} from "../src/utils/helpers.js";
import { AgentStatus } from "../src/enums/agent-status.js";

describe("utils/helpers.ts", () => {
  describe("displayName", () => {
    it("should capitalize single word", () => {
      expect(displayName("researcher")).toBe("Researcher");
    });

    it("should capitalize each word in hyphenated name", () => {
      expect(displayName("agent-name")).toBe("Agent Name");
    });

    it("should handle already capitalized names", () => {
      expect(displayName("Researcher")).toBe("Researcher");
    });

    it("should handle multiple hyphens", () => {
      expect(displayName("my-agent-name")).toBe("My Agent Name");
    });

    it("should handle single character words", () => {
      expect(displayName("a-b-c")).toBe("A B C");
    });
  });

  describe("truncate", () => {
    it("should not truncate short strings", () => {
      expect(truncate("hello", 10)).toBe("hello");
    });

    it("should truncate long strings with ellipsis", () => {
      expect(truncate("hello world", 5)).toBe("hello…");
    });

    it("should truncate at exact boundary", () => {
      expect(truncate("hello", 5)).toBe("hello");
    });

    it("should handle empty string", () => {
      expect(truncate("", 10)).toBe("");
    });

    it("should handle maxLength of 1", () => {
      expect(truncate("hello", 1)).toBe("h…");
    });
  });

  describe("formatElapsed", () => {
    it("should format 0ms as 0s", () => {
      expect(formatElapsed(0)).toBe("0s");
    });

    it("should format 1000ms as 1s", () => {
      expect(formatElapsed(1000)).toBe("1s");
    });

    it("should format 1500ms as 2s (rounded up)", () => {
      expect(formatElapsed(1500)).toBe("2s");
    });

    it("should format 500ms as 1s (rounded up)", () => {
      expect(formatElapsed(500)).toBe("1s");
    });

    it("should format 60000ms as 60s", () => {
      expect(formatElapsed(60000)).toBe("60s");
    });

    it("should format 999ms as 1s (rounded up)", () => {
      expect(formatElapsed(999)).toBe("1s");
    });
  });

  describe("formatOutput", () => {
    it("should not truncate short output", () => {
      const short = "a".repeat(100);
      expect(formatOutput(short)).toBe(short);
    });

    it("should truncate long output with suffix", () => {
      const long = "a".repeat(10000);
      const result = formatOutput(long);
      expect(result).toContain("[truncated]");
      expect(result.length).toBeLessThan(long.length);
    });

    it("should truncate at exactly MAX_OUTPUT_LENGTH", () => {
      const boundary = "a".repeat(8001);
      const result = formatOutput(boundary);
      expect(result.length).toBe(8001 + 16); // + length of "\n\n... [truncated]"
    });

    it("should handle empty string", () => {
      expect(formatOutput("")).toBe("");
    });
  });

  describe("formatExpandedOutput", () => {
    it("should not truncate short output", () => {
      const short = "a".repeat(100);
      expect(formatExpandedOutput(short)).toBe(short);
    });

    it("should truncate long output with suffix", () => {
      const long = "a".repeat(5000);
      const result = formatExpandedOutput(long);
      expect(result).toContain("[truncated]");
    });

    it("should truncate at exactly MAX_EXPANDED_OUTPUT_LENGTH", () => {
      const boundary = "a".repeat(4001);
      const result = formatExpandedOutput(boundary);
      expect(result.length).toBe(4001 + 15); // + length of "\n... [truncated]"
    });
  });

  describe("getStatusColor", () => {
    it("should return dim for idle", () => {
      expect(getStatusColor(AgentStatus.IDLE)).toBe("dim");
    });

    it("should return accent for running", () => {
      expect(getStatusColor(AgentStatus.RUNNING)).toBe("accent");
    });

    it("should return success for done", () => {
      expect(getStatusColor(AgentStatus.DONE)).toBe("success");
    });

    it("should return error for error", () => {
      expect(getStatusColor(AgentStatus.ERROR)).toBe("error");
    });
  });

  describe("getStatusIcon", () => {
    it("should return circle for idle", () => {
      expect(getStatusIcon(AgentStatus.IDLE)).toBe("○");
    });

    it("should return filled circle for running", () => {
      expect(getStatusIcon(AgentStatus.RUNNING)).toBe("●");
    });

    it("should return check for done", () => {
      expect(getStatusIcon(AgentStatus.DONE)).toBe("✓");
    });

    it("should return cross for error", () => {
      expect(getStatusIcon(AgentStatus.ERROR)).toBe("✗");
    });
  });

  describe("renderAnimatedDots", () => {
    it("should render dots", () => {
      const theme = { fg: vi.fn((color: string, text: string) => `[${color}${text}]`) };
      const result = renderAnimatedDots(5, 0, theme);
      expect(result).toBeDefined();
      expect(typeof result).toBe("string");
      expect(result.length).toBeGreaterThan(0);
    });

    it("should call theme.fg for each dot", () => {
      const theme = { fg: vi.fn((color: string, text: string) => text) };
      renderAnimatedDots(3, 0, theme);
      expect(theme.fg).toHaveBeenCalled();
    });

    it("should produce different output with different frames", () => {
      const theme = { fg: vi.fn((color: string, text: string) => `[${color}]`) };
      const result1 = renderAnimatedDots(5, 0, theme);
      const result2 = renderAnimatedDots(5, 3, theme);
      // Frame 0: pos 0,1,2 get accent/success/warning, pos 3,4 get dim
      // Frame 3: pos 3,4,5 get accent/success/warning, pos 0,1 get dim
      // The color assignments should differ
      expect(result1).not.toBe(result2);
    });

    it("should handle zero dots", () => {
      const theme = { fg: vi.fn((color: string, text: string) => text) };
      const result = renderAnimatedDots(0, 0, theme);
      expect(result).toBe("");
    });

    it("should handle large number of dots", () => {
      const theme = { fg: vi.fn((color: string, text: string) => text) };
      const result = renderAnimatedDots(100, 50, theme);
      expect(result.length).toBe(100);
    });
  });
});
