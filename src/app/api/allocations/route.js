import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma";
import { authorize } from "../../../lib/authz";

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

const ACTIVE_ALLOCATION_STATUSES = ["ACTIVE", "OVERDUE"];
const ALLOCATE_ROLES = ["ADMIN", "ASSET_MANAGER"];

export async function GET() {
  const { session, status } = await authorize([]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  try {
    const [assets, users, departments, allocations, transfers] =
      await Promise.all([
        prisma.asset.findMany({
          select: {
            id: true,
            assetTag: true,
            name: true,
            status: true,
            category: { select: { name: true } },
            allocations: {
              where: { status: { in: ACTIVE_ALLOCATION_STATUSES } },
              select: {
                id: true,
                allocatedAt: true,
                expectedReturnDate: true,
                employee: { select: { id: true, name: true } },
                department: { select: { id: true, name: true } },
              },
              orderBy: { allocatedAt: "desc" },
              take: 1,
            },
          },
          orderBy: { assetTag: "asc" },
        }),
        prisma.user.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        prisma.department.findMany({
          select: { id: true, name: true, status: true },
          orderBy: { name: "asc" },
        }),
        prisma.allocation.findMany({
          select: {
            id: true,
            allocatedAt: true,
            expectedReturnDate: true,
            returnedAt: true,
            status: true,
            asset: { select: { assetTag: true, name: true } },
            employee: { select: { id: true, name: true } },
            department: { select: { id: true, name: true } },
          },
          orderBy: { allocatedAt: "desc" },
        }),
        prisma.transferRequest.findMany({
          select: {
            id: true,
            status: true,
            requestedAt: true,
            asset: { select: { assetTag: true, name: true } },
            requestedBy: { select: { name: true } },
            fromEmployee: { select: { name: true } },
            fromDepartment: { select: { name: true } },
            toEmployee: { select: { name: true } },
            toDepartment: { select: { name: true } },
            approvedBy: { select: { name: true } },
          },
          orderBy: { requestedAt: "desc" },
        }),
      ]);

    return NextResponse.json({ assets, users, departments, allocations, transfers });
  } catch {
    return NextResponse.json(
      { error: "Unable to load allocation data." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { session, status } = await authorize(ALLOCATE_ROLES);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  try {
    const body = await request.json();
    const assetId = body.assetId;

    if (!assetId) {
      return NextResponse.json(
        { error: "Please select an asset." },
        { status: 400 }
      );
    }

    const recipientType = body.recipientType;
    let employeeId = null;
    let departmentId = null;

    if (recipientType === "EMPLOYEE") {
      if (!body.employeeId) {
        return NextResponse.json(
          { error: "Please select an employee." },
          { status: 400 }
        );
      }
      employeeId = body.employeeId;
    } else if (recipientType === "DEPARTMENT") {
      if (!body.departmentId) {
        return NextResponse.json(
          { error: "Please select a department." },
          { status: 400 }
        );
      }
      departmentId = body.departmentId;
    } else {
      return NextResponse.json(
        { error: "Choose a recipient type: employee or department." },
        { status: 400 }
      );
    }

    let expectedReturnDate = null;
    if (body.expectedReturnDate) {
      const parsed = new Date(body.expectedReturnDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Expected return date is invalid." },
          { status: 400 }
        );
      }
      expectedReturnDate = parsed;
    }

    const allocation = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Asset" WHERE id = ${assetId} FOR UPDATE`;

      const asset = await tx.asset.findUnique({
        where: { id: assetId },
        select: { id: true, status: true },
      });

      if (!asset) {
        throw httpError(404, "Asset not found.");
      }
      if (asset.status !== "AVAILABLE") {
        throw httpError(
          409,
          "This asset is not available for allocation. It may already be allocated."
        );
      }

      const existing = await tx.allocation.findFirst({
        where: { assetId, status: { in: ACTIVE_ALLOCATION_STATUSES } },
        select: { id: true },
      });

      if (existing) {
        throw httpError(409, "This asset already has an active allocation.");
      }

      const created = await tx.allocation.create({
        data: {
          assetId,
          employeeId,
          departmentId,
          allocatedAt: new Date(),
          expectedReturnDate,
          status: "ACTIVE",
        },
      });

      await tx.asset.update({
        where: { id: assetId },
        data: { status: "ALLOCATED" },
      });

      await tx.activityLog.create({
        data: {
          userId: session.userId,
          action: "ALLOCATE",
          entityType: "ALLOCATION",
          entityId: created.id,
          createdAt: new Date(),
        },
      });

      return created;
    });

    return NextResponse.json(
      { message: "Asset allocated successfully.", allocation },
      { status: 201 }
    );
  } catch (error) {
    if (error && error.status) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Unable to allocate the asset." },
      { status: 500 }
    );
  }
}