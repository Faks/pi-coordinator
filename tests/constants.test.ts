import { describe, expect, it } from "vitest";
import {
  DEFAULT_MODEL,
  DOTS_COLORS,
  DOTS_GROUP_SIZE,
  DOTS_PERIOD,
  IMPLEMENTER_TOOLS,
  MAX_EXPANDED_OUTPUT_LENGTH,
  MAX_OUTPUT_LENGTH,
  NOTES_PREFIX,
  NOTIFY_ERROR,
  NOTIFY_INFO,
  NOTIFY_SUCCESS,
  NOTIFY_WARNING,
  PI_MODE,
  PI_NO_EXTENSIONS,
  PI_THINKING,
  RESEARCH_PREFIX,
  RESEARCHER_TOOLS,
  SCRATCHPAD_DIR,
  SCRATCHPAD_README,
  SESSION_DIR,
  SPEC_PREFIX,
  STATUS_UPDATE_INTERVAL,
  TICK_INTERVAL,
  TOOL_NAME,
  TMUX_PANE_SIZE,
  VERIFIER_TOOLS,
  VERIFY_PREFIX,
  WIDGET_COLUMNS,
  WIDGET_GAP,
  WIDGET_NAME,
} from "../src/constants.js";

describe("constants.ts", () => {
  describe("Paths", () => {
    it("should define correct scratchpad directory", () => {
      expect(SCRATCHPAD_DIR).toBe(".pi/scratchpad");
    });

    it("should define correct session directory", () => {
      expect(SESSION_DIR).toBe(".pi/agent-sessions");
    });
  });

  describe("Widget / Tool Names", () => {
    it("should define correct widget name", () => {
      expect(WIDGET_NAME).toBe("agent-team");
    });

    it("should define correct tool name", () => {
      expect(TOOL_NAME).toBe("dispatch_agent");
    });
  });

  describe("Pi Subprocess Flags", () => {
    it("should define correct pi mode", () => {
      expect(PI_MODE).toBe("json");
    });

    it("should define no-extensions flag", () => {
      expect(PI_NO_EXTENSIONS).toBe(true);
    });

    it("should define thinking off", () => {
      expect(PI_THINKING).toBe("off");
    });
  });

  describe("Default Values", () => {
    it("should define default model", () => {
      expect(DEFAULT_MODEL).toBe("openrouter/google/gemini-3-flash-preview");
    });

    it("should define tmux pane size", () => {
      expect(TMUX_PANE_SIZE).toBe("33%");
    });
  });

  describe("Timer Intervals", () => {
    it("should define status update interval (1000ms)", () => {
      expect(STATUS_UPDATE_INTERVAL).toBe(1000);
    });

    it("should define tick interval (1000ms)", () => {
      expect(TICK_INTERVAL).toBe(1000);
    });
  });

  describe("Output Truncation", () => {
    it("should define max output length", () => {
      expect(MAX_OUTPUT_LENGTH).toBe(8000);
    });

    it("should define max expanded output length", () => {
      expect(MAX_EXPANDED_OUTPUT_LENGTH).toBe(4000);
    });
  });

  describe("Notification Types", () => {
    it("should define info notification", () => {
      expect(NOTIFY_INFO).toBe("info");
    });

    it("should define success notification", () => {
      expect(NOTIFY_SUCCESS).toBe("success");
    });

    it("should define error notification", () => {
      expect(NOTIFY_ERROR).toBe("error");
    });

    it("should define warning notification", () => {
      expect(NOTIFY_WARNING).toBe("warning");
    });
  });

  describe("Agent Tool Sets", () => {
    it("should define researcher tools", () => {
      expect(RESEARCHER_TOOLS).toBe("read,write,grep,find,ls");
    });

    it("should define implementer tools", () => {
      expect(IMPLEMENTER_TOOLS).toBe("read,write,edit,bash");
    });

    it("should define verifier tools", () => {
      expect(VERIFIER_TOOLS).toBe("read,write,grep,find,ls,bash");
    });
  });

  describe("Scratchpad Naming", () => {
    it("should define research prefix", () => {
      expect(RESEARCH_PREFIX).toBe("research-");
    });

    it("should define spec prefix", () => {
      expect(SPEC_PREFIX).toBe("spec-");
    });

    it("should define verify prefix", () => {
      expect(VERIFY_PREFIX).toBe("verify-");
    });

    it("should define notes prefix", () => {
      expect(NOTES_PREFIX).toBe("notes-");
    });
  });

  describe("Scratchpad README", () => {
    it("should contain header", () => {
      expect(SCRATCHPAD_README).toContain("# Coordinator Scratchpad");
    });

    it("should contain naming conventions", () => {
      expect(SCRATCHPAD_README).toContain("## Naming Conventions");
    });

    it("should contain research prefix reference", () => {
      expect(SCRATCHPAD_README).toContain(RESEARCH_PREFIX);
    });

    it("should contain spec prefix reference", () => {
      expect(SCRATCHPAD_README).toContain(SPEC_PREFIX);
    });

    it("should contain verify prefix reference", () => {
      expect(SCRATCHPAD_README).toContain(VERIFY_PREFIX);
    });

    it("should contain notes prefix reference", () => {
      expect(SCRATCHPAD_README).toContain(NOTES_PREFIX);
    });

    it("should mention session wipe", () => {
      expect(SCRATCHPAD_README).toContain("wiped at the start");
    });
  });

  describe("Animation Constants", () => {
    it("should define dots period", () => {
      expect(DOTS_PERIOD).toBe(6);
    });

    it("should define dots group size", () => {
      expect(DOTS_GROUP_SIZE).toBe(3);
    });

    it("should define dots colors", () => {
      expect(DOTS_COLORS).toEqual(["accent", "success", "warning"]);
    });
  });

  describe("Widget Layout", () => {
    it("should define widget columns", () => {
      expect(WIDGET_COLUMNS).toBe(1);
    });

    it("should define widget gap", () => {
      expect(WIDGET_GAP).toBe(1);
    });
  });
});
