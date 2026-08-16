import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { requireAdminApi } from "../../../../lib/admin";

export async function GET() {
  const session = await requireAdminApi();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalDepartments,
      activeDepartments,
      totalAssets,
      availableAssets,
      pendingMaintenance,
      pendingTransfers,
      overdueAllocations,
      openAudits,
      recentActivity,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.user.count({ where: { status: "INACTIVE" } }),
      prisma.department.count(),
      prisma.department.count({ where: { status: "ACTIVE" } }),
      prisma.asset.count(),
      prisma.asset.count({ where: { status: "AVAILABLE" } }),
      prisma.maintenanceRequest.count({ where: { status: "PENDING" } }),
      prisma.transferRequest.count({ where: { status: "REQUESTED" } }),
      prisma.allocation.count({ where: { status: "OVERDUE" } }),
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
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalDepartments,
        activeDepartments,
        totalAssets,
        availableAssets,
        pendingMaintenance,
        pendingTransfers,
        overdueAllocations,
        openAudits,
      },
      recentActivity,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load dashboard data." },
      { status: 500 }
    );
  }
}
