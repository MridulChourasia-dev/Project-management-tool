"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUIStore } from "@/stores/ui-store";

export function useKeyboardShortcuts() {
  const router = useRouter();
  const setCommandOpen = useUIStore((s) => s.setCommandOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const openCreateTask = useUIStore((s) => s.openCreateTask);
  const gPressedAt = useRef<number>(0);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      // Cmd/Ctrl + K -> Command palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }

      if (isInput || e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();

      if (key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      if (key === "c" && Date.now() - gPressedAt.current > 800) {
        e.preventDefault();
        openCreateTask();
        return;
      }

      if (key === "g") {
        gPressedAt.current = Date.now();
        return;
      }

      if (Date.now() - gPressedAt.current <= 800) {
        gPressedAt.current = 0;
        const routes: Record<string, string> = {
          d: "/dashboard",
          b: "/board",
          t: "/tasks",
          p: "/projects",
          c: "/calendar",
          m: "/team",
          s: "/settings",
        };
        if (routes[key]) {
          e.preventDefault();
          router.push(routes[key]);
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, setCommandOpen, setShortcutsOpen, openCreateTask]);
}
