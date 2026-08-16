import { NextResponse } from "next/server";
import prisma from "../../../../../lib/prisma";
import { requireAdminApi } from "../../../../../lib/admin";
import { logActivity } from "../../../../../lib/activity";

async function isDuplicateName(name, excludeId) {
  const existing = await prisma.assetCategory.findFirst({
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
    const name = (body.name || "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Category name is required." },
        { status: 400 }
      );
    }

    const category = await prisma.assetCategory.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    if (await isDuplicateName(name, id)) {
      return NextResponse.json(
        { error: "A category with this name already exists." },
        { status: 409 }
      );
    }

    const updated = await prisma.assetCategory.update({
      where: { id },
      data: { name },
    });

    await logActivity({
      userId: session.userId,
      action: "UPDATE",
      entityType: "CATEGORY",
      entityId: updated.id,
    });

    return NextResponse.json({ message: "Category updated.", category: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update the category." },
      { status: 500 }
    );
  }
}