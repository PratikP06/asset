import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";
import { authorize } from "../../../lib/authz";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
const MANAGER_ROLES = ["ADMIN", "ASSET_MANAGER"];

export async function GET() {
  const { session, status } = await authorize([]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  try {
    const isManager = MANAGER_ROLES.includes(session.role);

    const [requests, users, myAssets] = await Promise.all([
      prisma.maintenanceRequest.findMany({
        where: isManager
          ? {}
          : {
              OR: [
                { requestedById: session.userId },
                { technicianId: session.userId },
              ],
            },
        select: {
          id: true,
          description: true,
          priority: true,
          status: true,
          photo: true,
          createdAt: true,
          resolvedAt: true,
          asset: { select: { id: true, assetTag: true, name: true } },
          requestedBy: { select: { id: true, name: true } },
          technician: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      (() => {
        if (session.role === "EMPLOYEE") {
          return prisma.allocation.findMany({
            where: {
              employeeId: session.userId,
              status: { in: ["ACTIVE", "OVERDUE"] },
            },
            select: { asset: { select: { id: true, assetTag: true, name: true } } },
          });
        }
        return prisma.asset.findMany({
          select: { id: true, assetTag: true, name: true },
          orderBy: { assetTag: "asc" },
        });
      })(),
    ]);

    const employeesOnly = session.role === "EMPLOYEE";
    const assets = employeesOnly ? myAssets.map((a) => a.asset) : myAssets;

    return NextResponse.json({
      requests,
      users,
      assets,
      role: session.role,
      userId: session.userId,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load maintenance requests." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { session, status } = await authorize([]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  try {
    const body = await request.json();
    const assetId = body.assetId;
    const description = (body.description || "").trim();
    const priority = body.priority || "MEDIUM";
    const photo = body.photo && String(body.photo).trim() ? String(body.photo).trim() : null;

    if (!assetId) {
      return NextResponse.json(
        { error: "Please select an asset." },
        { status: 400 }
      );
    }
    if (!description) {
      return NextResponse.json(
        { error: "Please describe the problem." },
        { status: 400 }
      );
    }
    if (!PRIORITIES.includes(priority)) {
      return NextResponse.json(
        { error: "Invalid priority. Choose LOW, MEDIUM, or HIGH." },
        { status: 400 }
      );
    }

    const asset = await prisma.asset.findUnique({
      where: { id: assetId },
      select: { id: true },
    });
    if (!asset) {
      return NextResponse.json({ error: "Asset not found." }, { status: 404 });
    }

    if (session.role === "EMPLOYEE") {
      const allocation = await prisma.allocation.findFirst({
        where: {
          assetId,
          employeeId: session.userId,
          status: { in: ["ACTIVE", "OVERDUE"] },
        },
        select: { id: true },
      });
      if (!allocation) {
        return NextResponse.json(
          { error: "You can only request maintenance for an asset allocated to you." },
          { status: 403 }
        );
      }
    }

    const createdRequest = await prisma.$transaction(async (tx) => {
      const created = await tx.maintenanceRequest.create({
        data: {
          assetId,
          requestedById: session.userId,
          description,
          priority,
          photo,
          status: "PENDING",
          createdAt: new Date(),
        },
      });

      await tx.activityLog.create({
        data: {
          userId: session.userId,
          action: "MAINTENANCE_REQUEST",
          entityType: "MAINTENANCE_REQUEST",
          entityId: created.id,
          createdAt: new Date(),
        },
      });

      return created;
    });

    return NextResponse.json(
      { message: "Maintenance request submitted.", request: createdRequest },
      { status: 201 }
    );
  } catch (error) {
    console.error("maintenance POST failed:", error);
    return NextResponse.json(
      { error: "Unable to submit the maintenance request." },
      { status: 500 }
    );
  }
}