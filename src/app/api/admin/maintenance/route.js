import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const requests = await prisma.maintenanceRequest.findMany({
      select: {
        id: true,
        description: true,
        priority: true,
        status: true,
        createdAt: true,
        resolvedAt: true,
        asset: { select: { id: true, assetTag: true, name: true } },
        requestedBy: { select: { id: true, name: true } },
        technician: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ requests });
  } catch {
    return NextResponse.json(
      { error: "Unable to load maintenance requests." },
      { status: 500 }
    );
  }
}