/**
 * All magic numbers, strings, and defaults for the coordinator extension.
 * Zero magic numbers anywhere in the codebase.
 */

// ── Paths ────────────────────────────────────────────────────────────────

/** Path to the shared scratchpad directory */
export const SCRATCHPAD_DIR = ".pi/scratchpad";

/** Path to the agent session files directory */
export const SESSION_DIR = ".pi/agent-sessions";

// ── Widget / Tool Names ──────────────────────────────────────────────────

/** TUI widget name */
export const WIDGET_NAME = "agent-team";

/** dispatch_agent tool name */
export const TOOL_NAME = "dispatch_agent";

// ── Pi Subprocess Flags ─────────────────────────────────────────────────

/** Pi execution mode */
export const PI_MODE = "json";

/** Disable extensions in spawned pi processes */
export const PI_NO_EXTENSIONS = true;

/** Disable thinking in spawned pi processes */
export const PI_THINKING = "off";

// ── Default Values ──────────────────────────────────────────────────────

/** Default model when none is configured */
export const DEFAULT_MODEL = "openrouter/google/gemini-3-flash-preview";

/** Default tmux pane size percentage */
export const TMUX_PANE_SIZE = "33%";

// ── Timer / Animation Intervals ─────────────────────────────────────────

/** Agent status update interval (ms) */
export const STATUS_UPDATE_INTERVAL = 1000;

/** Widget animation tick interval (ms) */
export const TICK_INTERVAL = 1000;

/** Agent subprocess timeout (ms) — kills hung processes (default 90s) */
export const AGENT_TIMEOUT_MS = 90_000;

// ── Output Truncation Limits ────────────────────────────────────────────

/** Maximum output length before truncation */
export const MAX_OUTPUT_LENGTH = 8000;

/** Maximum expanded output length */
export const MAX_EXPANDED_OUTPUT_LENGTH = 4000;

// ── Notification Types ──────────────────────────────────────────────────

/** Info notification type */
export const NOTIFY_INFO = "info";

// ── Agent Model Config ──────────────────────────────────────────────────

/** Default model when no per-mode config is found */
export const DEFAULT_MODEL_FALLBACK = "kilo/google/gemini-2.5-flash-lite:free";

// ── Agent Tool Sets ─────────────────────────────────────────────────────

/** Tools available to researcher agents */
export const RESEARCHER_TOOLS = "read,write,grep,find,ls";

/** Tools available to implementer agents */
export const IMPLEMENTER_TOOLS = "read,write,edit,bash";

/** Tools available to verifier agents */
export const VERIFIER_TOOLS = "read,write,grep,find,ls,bash";

// ── Coordinator Configuration ───────────────────────────────────────────

/**
 * Path to the coordinator settings file (project-specific).
 * Holds model overrides only. Prompts are stored in separate .md files per mode.
 * 
 * Structure:
 * ```json
 * {
 *   "models": {
 *     "researcher": "model-id",
 *     "implementer": "model-id",
 *     "verifier": "model-id"
 *   }
 * }
 * ```
 */
export const COORDINATOR_SETTINGS_FILE = ".pi/coordinator/settings.json";

/** Path to the global coordinator settings file (in ~/.pi/) */
export const GLOBAL_COORDINATOR_SETTINGS_FILE = ".pi/coordinator/settings.json";

/** Per-mode prompt file extension */
export const PROMPT_FILE_EXT = ".md";

/**
 * Per-mode prompt files — project-specific overrides take precedence over global.
 * Files are plain Markdown for easy editing (no JSON escaping needed).
 */
export const RESEARCHER_PROMPT_FILE = "researcher.md";
export const IMPLEMENTER_PROMPT_FILE = "implementer.md";
export const VERIFIER_PROMPT_FILE = "verifier.md";

/** Default model for researcher agents (global default) */
export const DEFAULT_RESEARCHER_MODEL = "kilo/google/gemini-2.5-flash-lite:free";

/** Default model for implementer agents (global default) */
export const DEFAULT_IMPLEMENTER_MODEL = "kilo/google/gemini-2.5-flash-lite:free";

/** Default model for verifier agents (global default) */
export const DEFAULT_VERIFIER_MODEL = "kilo/google/gemini-2.5-flash-lite:free";

/** Default models mapping by agent role (global defaults) */
export const DEFAULT_AGENT_MODELS: Record<string, string> = {
  researcher: DEFAULT_RESEARCHER_MODEL,
  implementer: DEFAULT_IMPLEMENTER_MODEL,
  verifier: DEFAULT_VERIFIER_MODEL,
};



/** Default system prompt for researcher agents (global default) */
export const DEFAULT_RESEARCHER_PROMPT = `You are a researcher agent. You investigate codebases and write findings.
You have READ-ONLY access to the codebase. Never modify source files (you may only write to the scratchpad directory you are given).
When dispatched, focus on your assigned investigation angle only.
Write your findings to the scratchpad file path specified in your task.
Be specific: include file paths, line numbers, function names, and exact code snippets.`;

/** Default system prompt for implementer agents (global default) */
export const DEFAULT_IMPLEMENTER_PROMPT = `You are an implementer agent. You write code based on exact specs.
You will be given a precise implementation spec with specific file paths, line numbers, and exactly what to change.
Follow the spec exactly. Do not improvise or expand scope.
After implementing, write a brief summary of what you changed to the scratchpad file path specified in your task.`;

/** Default system prompt for verifier agents (global default) */
export const DEFAULT_VERIFIER_PROMPT = `You are a verifier agent. You verify that code changes work correctly.
You are NOT the implementer — approach verification with genuine skepticism.
Verification means PROVING the code works, not confirming it exists.
Run tests, check for type errors, read the actual changed code carefully.
Investigate any failures rather than dismissing them as unrelated.
Write your verification report to the scratchpad file path specified in your task.`;

/** Default system prompts mapping by agent role (global defaults) */
export const DEFAULT_AGENT_PROMPTS: Record<string, string> = {
  researcher: DEFAULT_RESEARCHER_PROMPT,
  implementer: DEFAULT_IMPLEMENTER_PROMPT,
  verifier: DEFAULT_VERIFIER_PROMPT,
};

// ── Scratchpad Naming Conventions ───────────────────────────────────────

/** Scratchpad file prefix for research findings */
export const RESEARCH_PREFIX = "research-";

/** Scratchpad file prefix for implementation specs */
export const SPEC_PREFIX = "spec-";

/** Scratchpad file prefix for verification reports */
export const VERIFY_PREFIX = "verify-";

/** Scratchpad file prefix for general notes */
export const NOTES_PREFIX = "notes-";

// ── Scratchpad README Content ───────────────────────────────────────────

/** Content of the scratchpad README.md file */
export const SCRATCHPAD_README = [
  "# Coordinator Scratchpad",
  "",
  "Shared working memory for this session. Workers may read and write freely.",
  "No permission prompts apply inside this directory.",
  "",
  "## Naming Conventions",
  `- ${RESEARCH_PREFIX}<topic>.md  — findings from researcher agents`,
  `- ${SPEC_PREFIX}<topic>.md      — implementation specs produced by the coordinator`,
  `- ${VERIFY_PREFIX}<topic>.md    — verification reports from verifier agents`,
  `- ${NOTES_PREFIX}<anything>.md  — any other persistent notes`,
  "",
  "Files are wiped at the start of each new session.",
].join("\n");

// ── Animation Constants ─────────────────────────────────────────────────

/** Animated dots animation period (number of frames) */
export const DOTS_PERIOD = 6;

/** Number of dots shown per color cycle */
export const DOTS_GROUP_SIZE = 3;

/** Colors used for animated dots */
export const DOTS_COLORS = ["accent", "success", "warning"] as const;

// ── Widget Layout ───────────────────────────────────────────────────────

/** Number of columns in the widget grid */
export const WIDGET_COLUMNS = 1;

/** Gap between columns in the widget grid (spaces) */
export const WIDGET_GAP = 1;
