/**
 * ModelConfigManager — manages per-mode model and system prompt configuration.
 *
 * Configuration structure:
 * - Models: `~/.pi/coordinator/settings.json` and `<project>/.pi/coordinator/settings.json`
 *   Holds short model IDs in JSON format.
 * - Prompts: `~/.pi/coordinator/{role}.md` and `<project>/.pi/coordinator/{role}.md`
 *   Holds long system prompts as plain Markdown (no JSON escaping needed).
 *
 * Resolution order: CLI override > Project config > Global config > Defaults
 */

"use strict";

import { existsSync, readFileSync, writeFileSync, mkdirSync, homedir } from "node:fs";
import { join, resolve } from "node:path";
import {
  COORDINATOR_SETTINGS_FILE,
  GLOBAL_COORDINATOR_SETTINGS_FILE,
  RESEARCHER_PROMPT_FILE,
  IMPLEMENTER_PROMPT_FILE,
  VERIFIER_PROMPT_FILE,
  PROMPT_FILE_EXT,
  DEFAULT_AGENT_MODELS,
  DEFAULT_AGENT_PROMPTS,
  DEFAULT_MODEL_FALLBACK,
} from "../constants.js";
import type { AgentRole } from "../enums/agent-role.js";

/**
 * Configuration for per-mode models.
 */
export interface ModelConfig {
  researcher?: string;
  implementer?: string;
  verifier?: string;
}

/**
 * Combined configuration for models (prompts are loaded from separate .md files).
 */
export interface AgentConfig {
  model: ModelConfig;
}

/**
 * Options for the model configuration manager.
 */
export interface ModelConfigOptions {
  cwd: string;
}

/**
 * Manages per-mode model and system prompt configuration.
 * Models are stored in settings.json (JSON), prompts in separate .md files (plain text).
 * Resolution order: CLI override > Project config > Global config > Defaults
 */
export class ModelConfigManager {
  private projectModelConfig: ModelConfig = {};
  private globalModelConfig: ModelConfig = {};
  private cwd: string;
  private projectModelConfigPath: string;
  private globalModelConfigPath: string;

  constructor(options: ModelConfigOptions) {
    this.cwd = options.cwd;
    this.projectModelConfigPath = join(options.cwd, COORDINATOR_SETTINGS_FILE);
    
    // Global config paths (in home directory)
    const homeDir = homedir();
    this.globalModelConfigPath = join(homeDir, ".pi", GLOBAL_COORDINATOR_SETTINGS_FILE);
    
    this.loadProjectModelConfig();
    this.loadGlobalModelConfig();
  }

  /**
   * Gets the path to a prompt file for a given role (project or global).
   */
  private getPromptPath(role: AgentRole, isGlobal: boolean): string {
    const promptFile = this.getPromptFileName(role);
    if (isGlobal) {
      return join(homedir(), ".pi", "coordinator", promptFile);
    }
    return join(this.cwd, ".pi", "coordinator", promptFile);
  }

  /**
   * Gets the prompt file name for a given role.
   */
  private getPromptFileName(role: AgentRole): string {
    return `${role}${PROMPT_FILE_EXT}`;
  }

  /**
   * Loads the project model configuration from the settings file.
   */
  private loadProjectModelConfig(): void {
    if (!existsSync(this.projectModelConfigPath)) {
      return;
    }

    try {
      const raw = readFileSync(this.projectModelConfigPath, "utf-8");
      const config = JSON.parse(raw) as AgentConfig;
      this.projectModelConfig = config.model || {};
    } catch {
      // Config file is invalid — use defaults
      this.projectModelConfig = {};
    }
  }

  /**
   * Persists the project model configuration to the settings file.
   */
  private persistProjectModelConfig(): void {
    const configDir = join(this.cwd, ".pi", "coordinator");
    if (!existsSync(configDir)) {
      mkdirSync(configDir, { recursive: true });
    }
    const config: AgentConfig = { model: this.projectModelConfig };
    writeFileSync(this.projectModelConfigPath, JSON.stringify(config, null, 2), "utf-8");
  }

  /**
   * Loads the global model configuration from the settings file.
   */
  private loadGlobalModelConfig(): void {
    if (!existsSync(this.globalModelConfigPath)) {
      return;
    }

    try {
      const raw = readFileSync(this.globalModelConfigPath, "utf-8");
      const config = JSON.parse(raw) as AgentConfig;
      this.globalModelConfig = config.model || {};
    } catch {
      // Config file is invalid — use defaults
      this.globalModelConfig = {};
    }
  }

  /**
   * Persists the global model configuration to the settings file.
   */
  private persistGlobalModelConfig(): void {
    const configDir = join(homedir(), ".pi", "coordinator");
    if (!existsSync(configDir)) {
      mkdirSync(configDir, { recursive: true });
    }
    const config: AgentConfig = { model: this.globalModelConfig };
    writeFileSync(this.globalModelConfigPath, JSON.stringify(config, null, 2), "utf-8");
  }

  /**
   * Reads a prompt file for a given role.
   * Returns the file contents, or undefined if the file doesn't exist.
   */
  private readPromptFile(role: AgentRole, isGlobal: boolean): string | undefined {
    const promptPath = this.getPromptPath(role, isGlobal);
    if (!existsSync(promptPath)) {
      return undefined;
    }

    try {
      return readFileSync(promptPath, "utf-8");
    } catch {
      return undefined;
    }
  }

  /**
   * Writes a prompt file for a given role.
   */
  private writePromptFile(role: AgentRole, prompt: string, isGlobal: boolean): void {
    const promptPath = this.getPromptPath(role, isGlobal);
    const configDir = join(promptPath, "..");
    if (!existsSync(configDir)) {
      mkdirSync(configDir, { recursive: true });
    }
    writeFileSync(promptPath, prompt, "utf-8");
  }

  /**
   * Gets the model for a given agent role.
   *
   * Priority:
   * 1. CLI override (if set)
   * 2. Project config (from settings.json)
   * 3. Global config (from settings.json)
   * 4. Default model for the role
   * 5. Global fallback
   *
   * @param role - The agent role
   * @param cliOverride - Optional CLI override
   * @returns The resolved model string
   */
  getModel(role: AgentRole, cliOverride?: string): string {
    // 1. CLI override takes highest priority
    if (cliOverride) {
      return cliOverride;
    }

    // 2. Project config override
    const projectModel = this.projectModelConfig[role];
    if (projectModel) {
      return projectModel;
    }

    // 3. Global config override
    const globalModel = this.globalModelConfig[role];
    if (globalModel) {
      return globalModel;
    }

    // 4. Default model for the role
    const defaultModel = DEFAULT_AGENT_MODELS[role];
    if (defaultModel) {
      return defaultModel;
    }

    // 5. Global fallback
    return DEFAULT_MODEL_FALLBACK;
  }

  /**
   * Sets the model for a given agent role.
   *
   * @param role - The agent role
   * @param model - The model to set
   * @param isGlobal - Whether to set globally or for the current project
   */
  setModel(role: AgentRole, model: string, isGlobal: boolean = false): void {
    if (isGlobal) {
      this.globalModelConfig[role] = model;
      this.persistGlobalModelConfig();
    } else {
      this.projectModelConfig[role] = model;
      this.persistProjectModelConfig();
    }
  }

  /**
   * Gets the system prompt for a given agent role.
   *
   * Priority:
   * 1. CLI override (if set)
   * 2. Project prompt file (<project>/.pi/coordinator/{role}.md)
   * 3. Global prompt file (~/.pi/coordinator/{role}.md)
   * 4. Default system prompt for the role
   *
   * @param role - The agent role
   * @param cliOverride - Optional CLI override
   * @returns The resolved system prompt string
   */
  getPrompt(role: AgentRole, cliOverride?: string): string {
    // 1. CLI override takes highest priority
    if (cliOverride) {
      return cliOverride;
    }

    // 2. Project prompt file (if exists)
    const projectPrompt = this.readPromptFile(role, false);
    if (projectPrompt) {
      return projectPrompt;
    }

    // 3. Global prompt file (if exists)
    const globalPrompt = this.readPromptFile(role, true);
    if (globalPrompt) {
      return globalPrompt;
    }

    // 4. Default system prompt for the role
    return DEFAULT_AGENT_PROMPTS[role] || "";
  }

  /**
   * Sets the system prompt for a given agent role.
   * Writes to a separate .md file per role.
   *
   * @param role - The agent role
   * @param prompt - The system prompt to set
   * @param isGlobal - Whether to set globally or for the current project
   */
  setPrompt(role: AgentRole, prompt: string, isGlobal: boolean = false): void {
    this.writePromptFile(role, prompt, isGlobal);
  }

  /**
   * Gets the current project model configuration.
   *
   * @returns The current project model configuration
   */
  getProjectModelConfig(): ModelConfig {
    return { ...this.projectModelConfig };
  }

  /**
   * Gets the current global model configuration.
   *
   * @returns The current global model configuration
   */
  getGlobalModelConfig(): ModelConfig {
    return { ...this.globalModelConfig };
  }

  /**
   * Resets the project model configuration to defaults.
   */
  resetProjectModel(): void {
    this.projectModelConfig = {};
    this.persistProjectModelConfig();
  }

  /**
   * Resets the global model configuration to defaults.
   */
  resetGlobalModel(): void {
    this.globalModelConfig = {};
    this.persistGlobalModelConfig();
  }

  /**
   * Gets all configured models (with proper priority resolution).
   *
   * @returns A map of role to model
   */
  getAllModels(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const role of Object.keys(DEFAULT_AGENT_MODELS)) {
      result[role] = this.getModel(role as AgentRole);
    }
    return result;
  }

  /**
   * Gets all configured prompts (with proper priority resolution).
   *
   * @returns A map of role to prompt
   */
  getAllPrompts(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const role of Object.keys(DEFAULT_AGENT_PROMPTS)) {
      result[role] = this.getPrompt(role as AgentRole);
    }
    return result;
  }
}
