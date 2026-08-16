import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const cycles = await prisma.auditCycle.findMany({
      select: {
        id: true,
        scopeDepartment: { select: { id: true, name: true } },
        scopeLocation: true,
        startDate: true,
        endDate: true,
        status: true,
        createdBy: { select: { id: true, name: true } },
        assignments: {
          select: {
            id: true,
            auditor: { select: { id: true, name: true } },
          },
        },
        results: {
          select: {
            id: true,
            result: true,
            notes: true,
            asset: { select: { id: true, assetTag: true, name: true } },
            auditor: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { startDate: "desc" },
    });

    return NextResponse.json({ cycles });
  } catch {
    return NextResponse.json(
      { error: "Unable to load audit cycles." },
      { status: 500 }
    );
  }
}