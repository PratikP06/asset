import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { authorize } from "../../../../lib/authz";

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

const ACTIVE_ALLOCATION_STATUSES = ["ACTIVE", "OVERDUE"];

export async function POST(request) {
  const { session, status } = await authorize([]);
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

    const destinationType = body.destinationType;
    let toEmployeeId = null;
    let toDepartmentId = null;

    if (destinationType === "EMPLOYEE") {
      if (!body.toEmployeeId) {
        return NextResponse.json(
          { error: "Please select a destination employee." },
          { status: 400 }
        );
      }
      toEmployeeId = body.toEmployeeId;
    } else if (destinationType === "DEPARTMENT") {
      if (!body.toDepartmentId) {
        return NextResponse.json(
          { error: "Please select a destination department." },
          { status: 400 }
        );
      }
      toDepartmentId = body.toDepartmentId;
    } else {
      return NextResponse.json(
        { error: "Choose a destination: employee or department." },
        { status: 400 }
      );
    }

    const transfer = await prisma.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({
        where: { id: assetId },
        select: { id: true },
      });
      if (!asset) {
        throw httpError(404, "Asset not found.");
      }

      const current = await tx.allocation.findFirst({
        where: { assetId, status: { in: ACTIVE_ALLOCATION_STATUSES } },
        select: { id: true, employeeId: true, departmentId: true },
      });
      if (!current) {
        throw httpError(
          409,
          "This asset is not currently allocated, so it cannot be transferred."
        );
      }

      const created = await tx.transferRequest.create({
        data: {
          assetId,
          requestedById: session.userId,
          fromEmployeeId: current.employeeId,
          fromDepartmentId: current.departmentId,
          toEmployeeId,
          toDepartmentId,
          status: "REQUESTED",
          requestedAt: new Date(),
        },
      });

      await tx.activityLog.create({
        data: {
          userId: session.userId,
          action: "TRANSFER_REQUEST",
          entityType: "TRANSFER_REQUEST",
          entityId: created.id,
          createdAt: new Date(),
        },
      });

      return created;
    });

    return NextResponse.json(
      { message: "Transfer request submitted.", transfer },
      { status: 201 }
    );
  } catch (error) {
    if (error && error.status) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Unable to submit the transfer request." },
      { status: 500 }
    );
  }
}