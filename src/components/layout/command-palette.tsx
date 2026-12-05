"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  FolderKanban,
  Kanban,
  LayoutDashboard,
  ListTodo,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import type { SafeUser, TaskItem } from "@/types";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

interface ProjectOption {
  id: string;
  name: string;
  color: string;
}

export function CommandPalette({
  projects,
  members,
}: {
  projects: ProjectOption[];
  members: SafeUser[];
}) {
  const router = useRouter();
  const open = useUIStore((s) => s.commandOpen);
  const setOpen = useUIStore((s) => s.setCommandOpen);
  const openCreateTask = useUIStore((s) => s.openCreateTask);
  const setSelectedTaskId = useUIStore((s) => s.setSelectedTaskId);
  const setActiveMemberFilter = useUIStore((s) => s.setActiveMemberFilter);

  const [tasks, setTasks] = useState<TaskItem[]>([]);

  useEffect(() => {
    if (!open) return;
    fetch("/api/tasks?pageSize=25", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.items) setTasks(data.items);
      })
      .catch(() => {});
  }, [open]);

  function runAndClose(fn: () => void) {
    setOpen(false);
    fn();
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search tasks, projects, members, or jump to page..." />
      <CommandList>
        <CommandEmpty>No matching results.</CommandEmpty>

        <CommandGroup heading="Quick Actions">
          <CommandItem onSelect={() => runAndClose(() => openCreateTask())}>
            <Plus className="size-3.5 text-primary" />
            Create New Task
            <span className="ml-auto text-[10px] text-muted-foreground">C</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Navigation">
          <CommandItem
            onSelect={() => runAndClose(() => router.push("/dashboard"))}
          >
            <LayoutDashboard className="size-3.5" />
            Dashboard
          </CommandItem>
          <CommandItem
            onSelect={() => runAndClose(() => router.push("/board"))}
          >
            <Kanban className="size-3.5" />
            Kanban Board
          </CommandItem>
          <CommandItem
            onSelect={() => runAndClose(() => router.push("/tasks"))}
          >
            <ListTodo className="size-3.5" />
            Tasks List
          </CommandItem>
          <CommandItem
            onSelect={() => runAndClose(() => router.push("/projects"))}
          >
            <FolderKanban className="size-3.5" />
            Projects
          </CommandItem>
          <CommandItem
            onSelect={() => runAndClose(() => router.push("/calendar"))}
          >
            <Calendar className="size-3.5" />
            Calendar
          </CommandItem>
          <CommandItem onSelect={() => runAndClose(() => router.push("/team"))}>
            <Users className="size-3.5" />
            Team
          </CommandItem>
          <CommandItem
            onSelect={() => runAndClose(() => router.push("/settings"))}
          >
            <Settings className="size-3.5" />
            Settings
          </CommandItem>
        </CommandGroup>

        {tasks.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Tasks">
              {tasks.map((task) => (
                <CommandItem
                  key={task.id}
                  value={`${task.title} ${task.project.name} ${task.assignee?.name ?? ""}`}
                  onSelect={() =>
                    runAndClose(() => setSelectedTaskId(task.id))
                  }
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: task.project.color }}
                  />
                  <span className="truncate">{task.title}</span>
                  <span className="ml-auto text-[10px] text-muted-foreground">
                    {task.assignee?.name ?? "Unassigned"}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {projects.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Projects">
              {projects.map((project) => (
                <CommandItem
                  key={project.id}
                  value={`project ${project.name}`}
                  onSelect={() =>
                    runAndClose(() => router.push(`/projects/${project.id}`))
                  }
                >
                  <span
                    className="size-2.5 rounded-sm"
                    style={{ backgroundColor: project.color }}
                  />
                  <span>{project.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {members.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Filter Board by Member">
              {members.map((member) => (
                <CommandItem
                  key={member.id}
                  value={`filter ${member.name}`}
                  onSelect={() =>
                    runAndClose(() => {
                      setActiveMemberFilter(member.id);
                      router.push("/board");
                    })
                  }
                >
                  <Users className="size-3.5" />
                  <span>Show {member.name}&apos;s tasks</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
