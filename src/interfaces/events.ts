"use strict";

/**
 * Event interfaces for the coordinator extension.
 */

import type { AgentStatus } from "../enums/agent-status.js";

/**
 * Emitted when an agent's status changes.
 */
export interface AgentStatusChangedEvent {
  agentName: string;
  newStatus: AgentStatus;
  elapsed: number;
}

/**
 * Emitted when the widget should update.
 */
export interface WidgetUpdateEvent {
  frame: number;
}
