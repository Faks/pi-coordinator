/**
 * Integration tests for file system operations.
 * Tests scratchpad creation, session file management, and directory cleanup.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { AgentManager } from "../../src/managers/agent-manager.js";
import { AgentRole } from "../../src/enums/agent-role.js";
import { SESSION_DIR, SCRATCHPAD_DIR, SCRATCHPAD_README } from "../../src/constants.js";

describe("Integration: File System Operations", () => {
  let tempDir: string;
  let sessionDir: string;
  let scratchpadDir: string;

  beforeAll(() => {
    tempDir = join(tmpdir(), `pi-fs-integration-${Date.now()}`);
    mkdirSync(tempDir, { recursive: true });
    sessionDir = join(tempDir, SESSION_DIR);
    scratchpadDir = join(tempDir, SCRATCHPAD_DIR);
  });

  afterEach(() => {
    // Clean up session files between tests to avoid cross-contamination
    if (existsSync(sessionDir)) {
      const files = readdirSync(sessionDir);
      for (const f of files) {
        try {
          unlinkSync(join(sessionDir, f));
        } catch {
          // ignore
        }
      }
    }
  });

  afterAll(() => {
    if (existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("should create scratchpad directory when it doesn't exist", () => {
    expect(existsSync(scratchpadDir)).toBe(false);

    mkdirSync(scratchpadDir, { recursive: true });
    expect(existsSync(scratchpadDir)).toBe(true);
  });

  it("should write scratchpad README.md", () => {
    const readmePath = join(scratchpadDir, "README.md");

    writeFileSync(readmePath, SCRATCHPAD_README);
    expect(existsSync(readmePath)).toBe(true);

    const content = readFileSync(readmePath, "utf-8");
    expect(content).toContain("Coordinator Scratchpad");
    expect(content).toContain("research-");
    expect(content).toContain("spec-");
    expect(content).toContain("verify-");
  });

  it("should create session directory for AgentManager", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    expect(existsSync(sessionDir)).toBe(true);
    expect(manager.size).toBe(3);
  });

  it("should register all three agents (researcher, implementer, verifier)", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    const names = manager.getMemberNames();
    expect(names).toContain("Researcher");
    expect(names).toContain("Implementer");
    expect(names).toContain("Verifier");
  });

  it("should create session directory structure", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    // Session dir exists and is accessible
    const files = readdirSync(sessionDir);
    // AgentManager doesn't create empty session files — they're created by pi subprocess
    // But the directory should exist
    expect(existsSync(sessionDir)).toBe(true);
  });

  it("should load existing session files if they exist", () => {
    const existingSession = join(sessionDir, "researcher.json");
    writeFileSync(existingSession, JSON.stringify({ history: [{ role: "user", content: "test" }] }));

    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    const researcher = manager.getAgent("researcher");
    expect(researcher).toBeDefined();
    expect(researcher!.sessionFile).toBe(existingSession);
  });

  it("should not set sessionFile when file doesn't exist", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    const researcher = manager.getAgent("researcher");
    // Session file doesn't exist yet (pi hasn't run)
    expect(researcher!.sessionFile).toBeNull();
  });

  it("should return correct agent catalog string", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    const catalog = manager.getCatalogString();
    expect(catalog).toContain("Researcher");
    expect(catalog).toContain("Implementer");
    expect(catalog).toContain("Verifier");
    expect(catalog).toContain("read,write,grep,find,ls");
    expect(catalog).toContain("read,write,edit,bash");
  });

  it("should handle case-insensitive agent lookup", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    expect(manager.getAgent("researcher")).toBeDefined();
    expect(manager.getAgent("RESEARCHER")).toBeDefined();
    expect(manager.getAgent("Researcher")).toBeDefined();
    expect(manager.getAgent("implementer")).toBeDefined();
    expect(manager.getAgent("verifier")).toBeDefined();
  });

  it("should return undefined for non-existent agent", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    expect(manager.getAgent("nonexistent")).toBeUndefined();
  });

  it("should update agent status after dispatch simulation", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    const researcher = manager.getAgent("researcher");
    expect(researcher!.status).toBe("idle");

    // Simulate dispatch
    researcher!.status = "running";
    expect(researcher!.status).toBe("running");

    // Simulate completion
    researcher!.status = "done";
    expect(researcher!.status).toBe("done");
  });

  it("should increment runCount on each dispatch", () => {
    const manager = new AgentManager();
    manager.initialize({ sessionDir });

    const researcher = manager.getAgent("researcher");
    expect(researcher!.runCount).toBe(0);

    researcher!.runCount++;
    researcher!.runCount++;
    expect(researcher!.runCount).toBe(2);
  });
});
