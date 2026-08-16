import { NextResponse } from "next/server";
import prisma from "../../../../../lib/prisma";
import { requireAdminApi } from "../../../../../lib/admin";
import { logActivity } from "../../../../../lib/activity";

const ROLES = ["EMPLOYEE", "DEPARTMENT_HEAD", "ASSET_MANAGER"];
const STATUSES = ["ACTIVE", "INACTIVE"];

export async function PATCH(request, { params }) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (id === session.userId && body.status === "INACTIVE") {
      return NextResponse.json(
        { error: "You cannot deactivate your own account." },
        { status: 400 }
      );
    }

    const data = {};

    if (body.role !== undefined) {
      if (!ROLES.includes(body.role)) {
        return NextResponse.json(
          { error: "Invalid role." },
          { status: 400 }
        );
      }
      data.role = body.role;
    }

    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return NextResponse.json(
          { error: "Invalid user status." },
          { status: 400 }
        );
      }
      data.status = body.status;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No changes provided." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
    });

    await logActivity({
      userId: session.userId,
      action: "UPDATE",
      entityType: "USER",
      entityId: updated.id,
    });

    return NextResponse.json({ message: "User updated.", user: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update the user." },
      { status: 500 }
    );
  }
}