import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";
import { logActivity } from "../../../../lib/activity";

const STATUSES = ["ACTIVE", "INACTIVE"];

async function isDuplicateName(name, excludeId) {
  const existing = await prisma.department.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
  return existing && existing.id !== excludeId;
}

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const departments = await prisma.department.findMany({
      select: {
        id: true,
        name: true,
        status: true,
        parentDepartment: { select: { id: true, name: true } },
        head: { select: { id: true, name: true } },
        _count: { select: { users: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ departments });
  } catch {
    return NextResponse.json(
      { error: "Unable to load departments." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = (body.name || "").trim();
    const status = body.status || "ACTIVE";
    const parentDepartmentId = body.parentDepartmentId || null;
    const headId = body.headId || null;

    if (!name) {
      return NextResponse.json(
        { error: "Department name is required." },
        { status: 400 }
      );
    }

    if (!STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Invalid department status." },
        { status: 400 }
      );
    }

    if (await isDuplicateName(name)) {
      return NextResponse.json(
        { error: "A department with this name already exists." },
        { status: 409 }
      );
    }

    if (parentDepartmentId) {
      const parent = await prisma.department.findUnique({
        where: { id: parentDepartmentId },
        select: { id: true },
      });
      if (!parent) {
        return NextResponse.json(
          { error: "Selected parent department does not exist." },
          { status: 400 }
        );
      }
    }

    if (headId) {
      const head = await prisma.user.findUnique({
        where: { id: headId },
        select: { id: true },
      });
      if (!head) {
        return NextResponse.json(
          { error: "Selected department head does not exist." },
          { status: 400 }
        );
      }
    }

    const department = await prisma.department.create({
      data: {
        name,
        status,
        parentDepartmentId,
        headId,
      },
    });

    await logActivity({
      userId: session.userId,
      action: "CREATE",
      entityType: "DEPARTMENT",
      entityId: department.id,
    });

    return NextResponse.json(
      { message: "Department created.", department },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create the department." },
      { status: 500 }
    );
  }
}