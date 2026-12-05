import { NextRequest } from "next/server";
import { AuthorizationError, requireWorkspaceContext } from "@/lib/permissions";
import { realtimeBroker, type WorkspaceEvent } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  let ctx;
  try {
    ctx = await requireWorkspaceContext();
  } catch (error) {
    const status = error instanceof AuthorizationError ? error.status : 401;
    return new Response("Unauthorized", { status });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (eventName: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(
              `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`
            )
          );
        } catch {
          // Stream closed
        }
      };

      send("connected", {
        workspaceId: ctx.workspace.id,
        userId: ctx.user.id,
        timestamp: Date.now(),
      });

      unsubscribe = realtimeBroker.subscribe(
        ctx.workspace.id,
        (event: WorkspaceEvent) => {
          send("workspace-event", event);
        }
      );

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          if (heartbeat) clearInterval(heartbeat);
        }
      }, 25000);

      request.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        if (unsubscribe) unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      if (unsubscribe) unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
