"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Lock, Mail, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/actions/auth.actions";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

const DEMO_MEMBERS = [
  { name: "Alex", role: "Owner", email: "alex@teamflow.dev", color: "#6366F1" },
  { name: "Maya", role: "Admin", email: "maya@teamflow.dev", color: "#EC4899" },
  { name: "Liam", role: "Member", email: "liam@teamflow.dev", color: "#10B981" },
];

export default function LoginPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  function onSubmit(values: LoginInput) {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await loginAction(values);
      if (!res.ok) {
        setErrorMsg(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("Welcome back to TeamFlow");
      router.push("/dashboard");
      router.refresh();
    });
  }

  function fillDemoUser(email: string) {
    form.setValue("email", email, { shouldValidate: true });
    form.setValue("password", "TeamFlow123!", { shouldValidate: true });
  }

  return (
    <Card className="border-border/80 bg-card/95 backdrop-blur-sm shadow-xl">
      <CardHeader className="space-y-1">
        <CardTitle className="text-lg">Sign in to workspace</CardTitle>
        <CardDescription>
          Enter your team credentials to access your shared workspace
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="alex@teamflow.dev"
                className="pl-9"
                {...form.register("email")}
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-xs text-red-500">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="pl-9"
                {...form.register("password")}
              />
            </div>
            {form.formState.errors.password && (
              <p className="text-xs text-red-500">
                {form.formState.errors.password.message}
              </p>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {errorMsg}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <div className="space-y-2.5 pt-1">
          <div className="flex items-center gap-2">
            <Separator className="flex-1" />
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Sparkles className="size-3 text-primary" />
              Seeded Demo Team
            </span>
            <Separator className="flex-1" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {DEMO_MEMBERS.map((member) => (
              <button
                key={member.email}
                type="button"
                onClick={() => fillDemoUser(member.email)}
                className="flex flex-col items-start rounded-lg border border-border bg-secondary/50 px-2.5 py-2 text-left transition-colors hover:border-primary/50 hover:bg-accent cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: member.color }}
                  />
                  <span className="text-xs font-medium">{member.name}</span>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {member.role}
                </span>
              </button>
            ))}
          </div>
          <p className="text-center text-[11px] text-muted-foreground">
            Click a member to populate dev seed credentials, then click Sign in.
          </p>
        </div>
      </CardContent>

      <CardFooter className="justify-center border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          Have a team invite token?{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            Join workspace
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
