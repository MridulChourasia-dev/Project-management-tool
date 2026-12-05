"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function useWorkspaceEvents(currentUserId: string) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const source = new EventSource("/api/events");

    source.addEventListener("connected", () => {
      setConnected(true);
    });

    source.addEventListener("workspace-event", (e) => {
      try {
        const data = JSON.parse(e.data) as { actorId?: string };
        // Refresh Server Component data when another team member makes a change
        if (data.actorId && data.actorId !== currentUserId) {
          router.refresh();
        }
      } catch {
        router.refresh();
      }
    });

    source.onerror = () => {
      setConnected(false);
    };

    return () => {
      source.close();
      setConnected(false);
    };
  }, [currentUserId, router]);

  return { connected };
}
