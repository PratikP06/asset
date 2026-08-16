import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";
import { logActivity } from "../../../../lib/activity";

async function isDuplicateName(name, excludeId) {
  const existing = await prisma.assetCategory.findFirst({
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
    const categories = await prisma.assetCategory.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { assets: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ categories });
  } catch {
    return NextResponse.json(
      { error: "Unable to load categories." },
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

    if (!name) {
      return NextResponse.json(
        { error: "Category name is required." },
        { status: 400 }
      );
    }

    if (await isDuplicateName(name)) {
      return NextResponse.json(
        { error: "A category with this name already exists." },
        { status: 409 }
      );
    }

    const category = await prisma.assetCategory.create({
      data: { name },
    });

    await logActivity({
      userId: session.userId,
      action: "CREATE",
      entityType: "CATEGORY",
      entityId: category.id,
    });

    return NextResponse.json(
      { message: "Category created.", category },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to create the category." },
      { status: 500 }
    );
  }
}