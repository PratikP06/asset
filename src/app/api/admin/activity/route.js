import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const logs = await prisma.activityLog.findMany({
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return NextResponse.json({ logs });
  } catch {
    return NextResponse.json(
      { error: "Unable to load activity logs." },
      { status: 500 }
    );
  }
}