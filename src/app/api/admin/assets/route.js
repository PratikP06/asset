import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";
import { logActivity } from "../../../../lib/activity";

const CONDITIONS = ["GOOD", "FAIR", "DAMAGED"];
const STATUSES = [
  "AVAILABLE",
  "ALLOCATED",
  "RESERVED",
  "UNDER_MAINTENANCE",
  "LOST",
  "RETIRED",
  "DISPOSED",
];

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const assets = await prisma.asset.findMany({
      select: {
        id: true,
        assetTag: true,
        name: true,
        category: { select: { id: true, name: true } },
        serialNumber: true,
        acquisitionDate: true,
        acquisitionCost: true,
        condition: true,
        location: true,
        documents: true,
        photo: true,
        isBookable: true,
        status: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ assets });
  } catch {
    return NextResponse.json({ error: "Unable to load assets." }, { status: 500 });
  }
}

export async function POST(request) {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();

    const assetTag = (body.assetTag || "").trim();
    const name = (body.name || "").trim();
    const categoryId = body.categoryId;

    if (!assetTag || !name || !categoryId) {
      return NextResponse.json(
        { error: "Asset tag, name, and category are required." },
        { status: 400 }
      );
    }

    if (body.condition && !CONDITIONS.includes(body.condition)) {
      return NextResponse.json(
        { error: "Invalid asset condition." },
        { status: 400 }
      );
    }

    if (body.status && !STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: "Invalid asset status." },
        { status: 400 }
      );
    }

    const category = await prisma.assetCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      return NextResponse.json(
        { error: "Selected category does not exist." },
        { status: 400 }
      );
    }

    const data = {
      assetTag,
      name,
      categoryId,
      serialNumber: body.serialNumber || null,
      acquisitionDate: body.acquisitionDate
        ? new Date(body.acquisitionDate)
        : null,
      acquisitionCost: body.acquisitionCost
        ? Number(body.acquisitionCost)
        : null,
      condition: body.condition || "GOOD",
      location: body.location || null,
      photo: body.photo || null,
      documents: body.documents || null,
      isBookable: Boolean(body.isBookable),
      status: body.status || "AVAILABLE",
    };

    const asset = await prisma.asset.create({ data });

    await logActivity({
      userId: session.userId,
      action: "CREATE",
      entityType: "ASSET",
      entityId: asset.id,
    });

    return NextResponse.json({ message: "Asset created.", asset }, { status: 201 });
  } catch (error) {
    if (error && error.code === "P2002") {
      return NextResponse.json(
        { error: "An asset with this asset tag already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create the asset." },
      { status: 500 }
    );
  }
}