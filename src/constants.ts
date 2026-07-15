"use strict";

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

// ── Output Truncation Limits ────────────────────────────────────────────

/** Maximum output length before truncation */
export const MAX_OUTPUT_LENGTH = 8000;

/** Maximum expanded output length */
export const MAX_EXPANDED_OUTPUT_LENGTH = 4000;

// ── Notification Types ──────────────────────────────────────────────────

/** Info notification type */
export const NOTIFY_INFO = "info";

/** Success notification type */
export const NOTIFY_SUCCESS = "success";

/** Error notification type */
export const NOTIFY_ERROR = "error";

/** Warning notification type */
export const NOTIFY_WARNING = "warning";

// ── Agent Tool Sets ─────────────────────────────────────────────────────

/** Tools available to researcher agents */
export const RESEARCHER_TOOLS = "read,write,grep,find,ls";

/** Tools available to implementer agents */
export const IMPLEMENTER_TOOLS = "read,write,edit,bash";

/** Tools available to verifier agents */
export const VERIFIER_TOOLS = "read,write,grep,find,ls,bash";

// ── Scratchpad Naming Conventions ───────────────────────────────────────

/** Scratchpad file prefix for research findings */
export const RESEARCH_PREFIX = "research-";

/** Scratchpad file prefix for implementation specs */
export const SPEC_PREFIX = "spec-";

/** Scratchpad file prefix for verification reports */
export const VERIFY_PREFIX = "verify-";

/** Scratchpad file prefix for general notes */
export const NOTES_PREFIX = "notes-";

/** Agent role name keys */
export const AGENT_RESEARCHER = "researcher";
export const AGENT_IMPLEMENTER = "implementer";
export const AGENT_VERIFIER = "verifier";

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

/** Coordinator system prompt template key */
export const PROMPT_COORDINATOR = "coordinator";

/** Researcher system prompt template key */
export const PROMPT_RESEARCHER = "researcher";

/** Implementer system prompt template key */
export const PROMPT_IMPLEMENTER = "implementer";

/** Verifier system prompt template key */
export const PROMPT_VERIFIER = "verifier";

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

/** Agent role display names */
export const DISPLAY_RESEARCHER = "Researcher";
export const DISPLAY_IMPLEMENTER = "Implementer";
export const DISPLAY_VERIFIER = "Verifier";
