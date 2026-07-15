/**
 * Shared setup/teardown for integration tests.
 * All integration tests are opt-in via INTEGRATION_TESTS=1 env var.
 */

import { beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

/**
 * Check if integration tests are enabled.
 */
export function isIntegrationEnabled(): boolean {
  return process.env.INTEGRATION_TESTS === "1";
}

/**
 * Create a temporary directory for a test session.
 */
export function createTempSession(): string {
  return join(tmpdir(), `pi-coordinator-integration-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
}

/**
 * Clean up a temporary session directory.
 */
export function cleanupTempSession(dir: string): void {
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Create a minimal scratchpad structure.
 */
export function createScratchpad(sessionDir: string): string {
  const scratchpadDir = join(sessionDir, ".pi", "scratchpad");
  mkdirSync(scratchpadDir, { recursive: true });
  return scratchpadDir;
}

/**
 * Create a minimal agent-sessions directory.
 */
export function createSessionDir(sessionDir: string): string {
  const sessionDirPath = join(sessionDir, ".pi", "agent-sessions");
  mkdirSync(sessionDirPath, { recursive: true });
  return sessionDirPath;
}

/**
 * Write a sample agent session file.
 */
export function writeAgentSession(sessionDir: string, agentName: string, content: string): string {
  const sessionFile = join(sessionDir, ".pi", "agent-sessions", `${agentName}.json`);
  mkdirSync(join(sessionFile, ".."), { recursive: true });
  // Write as file, not directory
  const { writeFileSync } = require("node:fs");
  writeFileSync(sessionFile, content);
  return sessionFile;
}

/**
 * Create a minimal test codebase for agents to work on.
 */
export function createTestCodebase(sessionDir: string): string {
  const srcDir = join(sessionDir, "src");
  mkdirSync(srcDir, { recursive: true });

  const { writeFileSync } = require("node:fs");

  // Create a simple test file
  writeFileSync(join(srcDir, "index.ts"), `
export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

export function add(a: number, b: number): number {
  return a + b;
}
`);

  return srcDir;
}
