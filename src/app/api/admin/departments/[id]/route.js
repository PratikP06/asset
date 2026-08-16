import { NextResponse } from "next/server";
import prisma from "../../../../../lib/prisma";
import { requireAdminApi } from "../../../../../lib/admin";
import { logActivity } from "../../../../../lib/activity";

const STATUSES = ["ACTIVE", "INACTIVE"];

async function isDuplicateName(name, excludeId) {
  const existing = await prisma.department.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
  return existing && existing.id !== excludeId;
}

export async function PATCH(request, { params }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();

    const department = await prisma.department.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!department) {
      return NextResponse.json(
        { error: "Department not found." },
        { status: 404 }
      );
    }

    const data = {};

    if (body.name !== undefined) {
      const name = (body.name || "").trim();
      if (!name) {
        return NextResponse.json(
          { error: "Department name is required." },
          { status: 400 }
        );
      }
      if (await isDuplicateName(name, id)) {
        return NextResponse.json(
          { error: "A department with this name already exists." },
          { status: 409 }
        );
      }
      data.name = name;
    }

    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return NextResponse.json(
          { error: "Invalid department status." },
          { status: 400 }
        );
      }
      data.status = body.status;
    }

    if (body.parentDepartmentId !== undefined) {
      if (body.parentDepartmentId === id) {
        return NextResponse.json(
          { error: "A department cannot be its own parent." },
          { status: 400 }
        );
      }
      if (body.parentDepartmentId) {
        const parent = await prisma.department.findUnique({
          where: { id: body.parentDepartmentId },
          select: { id: true },
        });
        if (!parent) {
          return NextResponse.json(
            { error: "Selected parent department does not exist." },
            { status: 400 }
          );
        }
      }
      data.parentDepartmentId = body.parentDepartmentId || null;
    }

    if (body.headId !== undefined) {
      if (body.headId) {
        const head = await prisma.user.findUnique({
          where: { id: body.headId },
          select: { id: true },
        });
        if (!head) {
          return NextResponse.json(
            { error: "Selected department head does not exist." },
            { status: 400 }
          );
        }
      }
      data.headId = body.headId || null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No changes provided." },
        { status: 400 }
      );
    }

    const updated = await prisma.department.update({
      where: { id },
      data,
    });

    await logActivity({
      userId: session.userId,
      action: "UPDATE",
      entityType: "DEPARTMENT",
      entityId: updated.id,
    });

    return NextResponse.json({ message: "Department updated.", department: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update the department." },
      { status: 500 }
    );
  }
}