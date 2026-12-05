"use client";

import { create } from "zustand";
import type { TaskPriority, TaskStatus } from "@prisma/client";

interface UIState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandOpen: boolean;
  shortcutsOpen: boolean;
  createTaskOpen: boolean;
  createTaskDefaultStatus: TaskStatus;
  createTaskDefaultProjectId: string | null;
  selectedTaskId: string | null;
  activeMemberFilter: string; // "ALL" | userId
  activeProjectFilter: string; // "ALL" | projectId
  activePriorityFilter: "ALL" | TaskPriority;
  searchQuery: string;

  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  openCreateTask: (opts?: { status?: TaskStatus; projectId?: string | null }) => void;
  closeCreateTask: () => void;
  setSelectedTaskId: (id: string | null) => void;
  setActiveMemberFilter: (memberId: string) => void;
  setActiveProjectFilter: (projectId: string) => void;
  setActivePriorityFilter: (priority: "ALL" | TaskPriority) => void;
  setSearchQuery: (query: string) => void;
  resetFilters: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  commandOpen: false,
  shortcutsOpen: false,
  createTaskOpen: false,
  createTaskDefaultStatus: "TODO",
  createTaskDefaultProjectId: null,
  selectedTaskId: null,
  activeMemberFilter: "ALL",
  activeProjectFilter: "ALL",
  activePriorityFilter: "ALL",
  searchQuery: "",

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
  openCreateTask: (opts) =>
    set({
      createTaskOpen: true,
      createTaskDefaultStatus: opts?.status ?? "TODO",
      createTaskDefaultProjectId: opts?.projectId ?? null,
    }),
  closeCreateTask: () => set({ createTaskOpen: false }),
  setSelectedTaskId: (id) => set({ selectedTaskId: id }),
  setActiveMemberFilter: (memberId) => set({ activeMemberFilter: memberId }),
  setActiveProjectFilter: (projectId) =>
    set({ activeProjectFilter: projectId }),
  setActivePriorityFilter: (priority) =>
    set({ activePriorityFilter: priority }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  resetFilters: () =>
    set({
      activeMemberFilter: "ALL",
      activeProjectFilter: "ALL",
      activePriorityFilter: "ALL",
      searchQuery: "",
    }),
}));
