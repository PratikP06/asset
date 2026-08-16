import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";

const OPEN_MAINTENANCE_STATUSES = [
  "PENDING",
  "APPROVED",
  "TECHNICIAN_ASSIGNED",
  "IN_PROGRESS",
];

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const [
      totalUsers,
      activeDepartments,
      totalAssets,
      availableAssets,
      allocatedAssets,
      assetsUnderMaintenance,
      openMaintenance,
      openAudits,
      recentActivity,
      recentMaintenance,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.department.count({ where: { status: "ACTIVE" } }),
      prisma.asset.count(),
      prisma.asset.count({ where: { status: "AVAILABLE" } }),
      prisma.asset.count({ where: { status: "ALLOCATED" } }),
      prisma.asset.count({ where: { status: "UNDER_MAINTENANCE" } }),
      prisma.maintenanceRequest.count({
        where: { status: { in: OPEN_MAINTENANCE_STATUSES } },
      }),
      prisma.auditCycle.count({ where: { status: "OPEN" } }),
      prisma.activityLog.findMany({
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
          user: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.maintenanceRequest.findMany({
        select: {
          id: true,
          description: true,
          priority: true,
          status: true,
          createdAt: true,
          asset: { select: { assetTag: true, name: true } },
          requestedBy: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        activeDepartments,
        totalAssets,
        availableAssets,
        allocatedAssets,
        assetsUnderMaintenance,
        openMaintenance,
        openAudits,
      },
      recentActivity,
      recentMaintenance,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load dashboard data." },
      { status: 500 }
    );
  }
}