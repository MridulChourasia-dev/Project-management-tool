"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  MailPlus,
  Shield,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import type { WorkspaceRole } from "@prisma/client";
import {
  inviteMemberAction,
  revokeInviteAction,
  updateMemberRoleAction,
} from "@/actions/team.actions";
import { cn } from "@/lib/utils";
import type { SafeUser, TeamMemberStats } from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function TeamView({
  currentUser,
  currentRole,
  members,
  invites,
}: {
  currentUser: SafeUser;
  currentRole: WorkspaceRole;
  members: TeamMemberStats[];
  invites: {
    id: string;
    email: string;
    token: string;
    role: string;
    expiresAt: string;
  }[];
}) {
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("MEMBER");
  const [isPending, startTransition] = useTransition();

  const canManage = currentRole === "OWNER" || currentRole === "ADMIN";
  const isOwner = currentRole === "OWNER";

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await inviteMemberAction({ email, role });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Invite created for ${res.data.email} (${res.data.token})`);
      setEmail("");
      setInviteOpen(false);
      router.refresh();
    });
  }

  function handleRevoke(id: string) {
    startTransition(async () => {
      const res = await revokeInviteAction(id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Invite revoked");
      router.refresh();
    });
  }

  function handleRoleChange(memberId: string, nextRole: WorkspaceRole) {
    startTransition(async () => {
      const res = await updateMemberRoleAction({ memberId, role: nextRole });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Member role updated");
      router.refresh();
    });
  }

  function copyToken(token: string) {
    navigator.clipboard?.writeText(token);
    toast.success(`Copied token ${token}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">
            Workspace Team ({members.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Monitor assigned tasks, completion velocity, and individual weekly
            workload.
          </p>
        </div>

        {canManage && (
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <MailPlus className="size-4" />
                Invite Member
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Invite Team Member</DialogTitle>
                <DialogDescription>
                  Generate an invite token. Only invited emails can register at{" "}
                  <code>/register</code>.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleInvite} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="invite-email">Email Address</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    required
                    placeholder="teammate@teamflow.dev"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Workspace Role</Label>
                  <Select
                    value={role}
                    onValueChange={(v) => setRole(v as WorkspaceRole)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MEMBER">Member</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setInviteOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isPending}>
                    {isPending && <Loader2 className="size-4 animate-spin" />}
                    Send Invite
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {members.map((m) => (
          <Card key={m.memberId} className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <UserAvatar user={m.user} size="lg" />
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{m.user.name}</CardTitle>
                      {m.user.id === currentUser.id && (
                        <Badge variant="default">You</Badge>
                      )}
                    </div>
                    <CardDescription className="mt-0.5">
                      {m.user.email}
                    </CardDescription>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <Badge
                  variant={
                    m.role === "OWNER"
                      ? "default"
                      : m.role === "ADMIN"
                      ? "info"
                      : "secondary"
                  }
                >
                  <Shield className="size-3" />
                  {m.role}
                </Badge>

                {isOwner && m.user.id !== currentUser.id && (
                  <Select
                    value={m.role}
                    onValueChange={(v) =>
                      handleRoleChange(m.memberId, v as WorkspaceRole)
                    }
                  >
                    <SelectTrigger className="h-7 w-28 text-[11px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MEMBER">Member</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                      <SelectItem value="OWNER">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-border bg-secondary/40 p-2.5">
                  <p className="text-lg font-bold tabular-nums">
                    {m.assignedTasks}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Assigned</p>
                </div>
                <div className="rounded-lg border border-border bg-secondary/40 p-2.5">
                  <p className="text-lg font-bold text-emerald-500 tabular-nums">
                    {m.completedTasks}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Completed</p>
                </div>
                <div className="rounded-lg border border-border bg-secondary/40 p-2.5">
                  <p className="text-lg font-bold text-blue-500 tabular-nums">
                    {m.pendingTasks}
                  </p>
                  <p className="text-[10px] text-muted-foreground">Pending</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-3.5" />
                    Workload ({m.estimatedHoursRemaining}h / 40h)
                  </span>
                  <span className="font-semibold tabular-nums">
                    {m.workloadPercent}%
                  </span>
                </div>
                <Progress
                  value={m.workloadPercent}
                  className="h-2"
                  indicatorClassName={cn(
                    m.workloadPercent >= 85
                      ? "bg-red-500"
                      : m.workloadPercent >= 60
                      ? "bg-amber-500"
                      : "bg-primary"
                  )}
                />
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground border-t border-border/60">
                {m.overdueTasks > 0 ? (
                  <span className="flex items-center gap-1 text-red-500 font-medium">
                    <AlertTriangle className="size-3" />
                    {m.overdueTasks} overdue
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-emerald-500">
                    <CheckCircle2 className="size-3" />
                    On track
                  </span>
                )}
                <span>Joined {format(new Date(m.joinedAt), "MMM d")}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pending Invites (Admin / Owner only) */}
      {canManage && invites.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              <CardTitle>Pending Team Invitations</CardTitle>
            </div>
            <CardDescription>
              Share the invite token with your teammate so they can register at{" "}
              <code>/register</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/30 px-3.5 py-2.5 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-medium">{inv.email}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Role: {inv.role} · Expires{" "}
                    {format(new Date(inv.expiresAt), "MMM d, yyyy")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <code className="rounded border border-border bg-card px-2 py-1 text-[11px] font-mono">
                    {inv.token}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => copyToken(inv.token)}
                  >
                    <Copy className="size-3" />
                    Copy
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-muted-foreground hover:text-red-500"
                    onClick={() => handleRevoke(inv.id)}
                    title="Revoke invite"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
