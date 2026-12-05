"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Loader2, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import {
  updateProfileAction,
  updateWorkspaceAction,
} from "@/actions/team.actions";
import { cn } from "@/lib/utils";
import type { SafeUser, WorkspaceSummary } from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const AVATAR_COLORS = [
  "#6366F1",
  "#EC4899",
  "#10B981",
  "#F59E0B",
  "#3B82F6",
  "#8B5CF6",
];

export function SettingsView({
  user,
  workspace,
}: {
  user: SafeUser;
  workspace: WorkspaceSummary;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(user.name);
  const [avatarColor, setAvatarColor] = useState(user.avatar ?? "#6366F1");

  const [wsName, setWsName] = useState(workspace.name);
  const [wsDesc, setWsDesc] = useState(workspace.description ?? "");

  const canEditWorkspace =
    workspace.role === "OWNER" || workspace.role === "ADMIN";

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateProfileAction({ name, avatar: avatarColor });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    });
  }

  function handleSaveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateWorkspaceAction({
        name: wsName,
        description: wsDesc,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Workspace updated");
      router.refresh();
    });
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Profile</CardTitle>
          <CardDescription>
            Update your display name and avatar accent color.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <UserAvatar
                user={{ name, avatar: avatarColor }}
                size="lg"
              />
              <div>
                <p className="text-sm font-medium">{name || user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Display Name</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Avatar Accent</Label>
              <div className="flex items-center gap-2">
                {AVATAR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarColor(hex)}
                    className={cn(
                      "size-7 rounded-full border-2 transition-transform cursor-pointer",
                      avatarColor.toUpperCase() === hex
                        ? "border-foreground scale-110"
                        : "border-transparent opacity-75 hover:opacity-100"
                    )}
                    style={{ backgroundColor: hex }}
                    aria-label={`Avatar color ${hex}`}
                  />
                ))}
              </div>
            </div>

            <Button type="submit" size="sm" disabled={isPending}>
              {isPending && <Loader2 className="size-3.5 animate-spin" />}
              Save Profile
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Switch between minimalist Dark and Light surfaces.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            {[
              { id: "dark", label: "Dark", icon: Moon },
              { id: "light", label: "Light", icon: Sun },
              { id: "system", label: "System", icon: Monitor },
            ].map((item) => {
              const Icon = item.icon;
              const active = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTheme(item.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-4 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Workspace Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Workspace Settings</CardTitle>
          <CardDescription>
            {canEditWorkspace
              ? "Manage your shared workspace metadata."
              : "Only workspace owners and admins can edit workspace metadata."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveWorkspace} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ws-name">Workspace Name</Label>
              <Input
                id="ws-name"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                disabled={!canEditWorkspace}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ws-desc">Description</Label>
              <Textarea
                id="ws-desc"
                rows={3}
                value={wsDesc}
                onChange={(e) => setWsDesc(e.target.value)}
                disabled={!canEditWorkspace}
              />
            </div>

            {canEditWorkspace && (
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending && <Loader2 className="size-3.5 animate-spin" />}
                Update Workspace
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
