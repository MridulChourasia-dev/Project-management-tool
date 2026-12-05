import { NextRequest, NextResponse } from "next/server";
import { TaskPriority, TaskStatus } from "@prisma/client";
import { getTasksList } from "@/lib/queries";
import { createTaskAction } from "@/actions/task.actions";
import { AuthorizationError } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get("page") ?? "1");
    const pageSize = Number(searchParams.get("pageSize") ?? "12");
    const search = searchParams.get("search") ?? undefined;
    const status = (searchParams.get("status") as TaskStatus | "ALL") ?? "ALL";
    const priority =
      (searchParams.get("priority") as TaskPriority | "ALL") ?? "ALL";
    const assigneeId = searchParams.get("assigneeId") ?? "ALL";
    const projectId = searchParams.get("projectId") ?? "ALL";
    const overdueOnly = searchParams.get("overdueOnly") === "true";

    const result = await getTasksList({
      page,
      pageSize,
      search,
      status,
      priority,
      assigneeId,
      projectId,
      overdueOnly,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch tasks" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const res = await createTaskAction(body);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json(res.data, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
