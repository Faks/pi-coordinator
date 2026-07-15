/**
 * Integration tests for TmuxLogger.
 * Tests log file creation, writing, and cleanup.
 * Note: Does NOT require actual tmux — tests file system behavior only.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { existsSync, readFileSync, unlinkSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { TmuxLogger } from "../../src/utils/tmux-logger.js";

describe("Integration: TmuxLogger", () => {
  let originalTmux: string | undefined;
  let tempDir: string;

  beforeEach(() => {
    // Save and clear TMUX env var for controlled testing
    originalTmux = process.env.TMUX;
    process.env.TMUX = "1"; // Simulate tmux environment
    tempDir = tmpdir();
  });

  afterEach(() => {
    // Restore original TMUX env var
    if (originalTmux !== undefined) {
      process.env.TMUX = originalTmux;
    } else {
      delete process.env.TMUX;
    }
  });

  it("should create a log file when TMUX is set", () => {
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string | null;

    expect(logFile).toBeTruthy();
    expect(existsSync(logFile!)).toBe(true);
  });

  it("should not create a log file when TMUX is not set", () => {
    delete process.env.TMUX;
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string | null;

    expect(logFile).toBeNull();
  });

  it("should write log entries to the log file", () => {
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string;

    logger.log("Researcher", "Reading file: src/index.ts");
    logger.log("Implementer", "Editing file: src/utils.ts");

    const content = readFileSync(logFile, "utf-8");
    expect(content).toContain("[Researcher] Reading file: src/index.ts");
    expect(content).toContain("[Implementer] Editing file: src/utils.ts");
  });

  it("should append multiple log entries", () => {
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string;

    for (let i = 0; i < 10; i++) {
      logger.log("Verifier", `Verification check ${i + 1}`);
    }

    const lines = readFileSync(logFile, "utf-8").split("\n").filter((l) => l.trim());
    expect(lines.length).toBe(10);
  });

  it("should handle log writes to non-existent file gracefully", () => {
    const logger = new TmuxLogger(tempDir);
    // Force logFile to null by simulating no TMUX
    const originalLog = (logger as unknown as Record<string, unknown>).logFile;
    (logger as unknown as Record<string, unknown>).logFile = null;

    expect(() => logger.log("Researcher", "Test")).not.toThrow();
    (logger as unknown as Record<string, unknown>).logFile = originalLog;
  });

  it("should handle errors in appendFileSync gracefully", () => {
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string;

    // Make the file read-only to simulate write failure
    const { chmodSync } = require("node:fs");
    chmodSync(logFile, 0o444);

    expect(() => logger.log("Researcher", "Test")).not.toThrow();

    // Restore permissions for cleanup
    chmodSync(logFile, 0o644);
  });

  it("should create unique log file names with timestamp", () => {
    const logger1 = new TmuxLogger(tempDir);
    const logger2 = new TmuxLogger(tempDir);

    const logFile1 = (logger1 as unknown as Record<string, unknown>).logFile as string;
    const logFile2 = (logger2 as unknown as Record<string, unknown>).logFile as string;

    // Log files should have different timestamps
    expect(logFile1).not.toBe(logFile2);
  });

  it("should create log file in tmpdir with pi-agents prefix", () => {
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string;

    expect(logFile).toContain(tmpdir());
    expect(logFile).toMatch(/pi-agents-\d+\.log/);
  });

  it("should initialize with empty log file", () => {
    const logger = new TmuxLogger(tempDir);
    const logFile = (logger as unknown as Record<string, unknown>).logFile as string;

    const content = readFileSync(logFile, "utf-8");
    expect(content).toBe("");
  });
});
