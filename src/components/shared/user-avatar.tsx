"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, getInitials } from "@/lib/utils";
import type { SafeUser } from "@/types";

export function UserAvatar({
  user,
  size = "sm",
  className,
}: {
  user: Pick<SafeUser, "name" | "avatar">;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "size-5 text-[10px]"
      : size === "sm"
      ? "size-7 text-[11px]"
      : size === "md"
      ? "size-9 text-xs"
      : "size-11 text-sm";

  const bg = user.avatar && user.avatar.startsWith("#") ? user.avatar : "#6366F1";

  return (
    <Avatar className={cn(sizeClass, "ring-1 ring-border", className)}>
      <AvatarFallback
        style={{ backgroundColor: `${bg}22`, color: bg }}
        className="font-semibold"
      >
        {getInitials(user.name)}
      </AvatarFallback>
    </Avatar>
  );
}
