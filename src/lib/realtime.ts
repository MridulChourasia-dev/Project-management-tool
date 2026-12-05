import { EventEmitter } from "events";

export type WorkspaceEventType =
  | "task:created"
  | "task:updated"
  | "task:moved"
  | "task:deleted"
  | "comment:created"
  | "project:created"
  | "project:updated"
  | "project:deleted"
  | "notification:created"
  | "team:updated";

export interface WorkspaceEvent {
  type: WorkspaceEventType;
  workspaceId: string;
  actorId: string;
  entityId?: string;
  timestamp: number;
}

/**
 * Extension point for real-time collaboration.
 * Currently backed by an in-process EventEmitter feeding Server-Sent Events (/api/events).
 * Can be swapped to Redis Pub/Sub or a WebSocket gateway without changing callers.
 */
class InMemoryRealtimeBroker {
  private emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(100);
  }

  publish(event: Omit<WorkspaceEvent, "timestamp">) {
    const payload: WorkspaceEvent = {
      ...event,
      timestamp: Date.now(),
    };
    this.emitter.emit(`workspace:${event.workspaceId}`, payload);
  }

  subscribe(
    workspaceId: string,
    listener: (event: WorkspaceEvent) => void
  ): () => void {
    const channel = `workspace:${workspaceId}`;
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }
}

const globalForRealtime = globalThis as unknown as {
  realtimeBroker: InMemoryRealtimeBroker | undefined;
};

export const realtimeBroker =
  globalForRealtime.realtimeBroker ?? new InMemoryRealtimeBroker();

if (process.env.NODE_ENV !== "production") {
  globalForRealtime.realtimeBroker = realtimeBroker;
}
