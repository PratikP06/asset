import { NextResponse } from "next/server";
import prisma from "../../../../../lib/prisma";
import { authorize } from "../../../../../lib/authz";

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

const APPROVE_ROLES = ["ADMIN", "ASSET_MANAGER", "DEPARTMENT_HEAD"];
const ACTIVE_ALLOCATION_STATUSES = ["ACTIVE", "OVERDUE"];

export async function PATCH(request, { params }) {
  const { session, status } = await authorize(APPROVE_ROLES);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const action = body.action;

    if (action !== "APPROVE" && action !== "REJECT") {
      return NextResponse.json(
        { error: "Invalid action. Use APPROVE or REJECT." },
        { status: 400 }
      );
    }

    if (action === "APPROVE") {
      await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "TransferRequest" WHERE id = ${id} FOR UPDATE`;
        await tx.$queryRaw`SELECT id FROM "Asset" WHERE id = (SELECT "assetId" FROM "TransferRequest" WHERE id = ${id}) FOR UPDATE`;

        const transfer = await tx.transferRequest.findUnique({
          where: { id },
          select: {
            id: true,
            status: true,
            assetId: true,
            fromEmployeeId: true,
            fromDepartmentId: true,
            toEmployeeId: true,
            toDepartmentId: true,
          },
        });

        if (!transfer) {
          throw httpError(404, "Transfer request not found.");
        }
        if (transfer.status !== "REQUESTED") {
          throw httpError(409, "This request has already been actioned.");
        }

        const oldAllocation = await tx.allocation.findFirst({
          where: {
            assetId: transfer.assetId,
            status: { in: ACTIVE_ALLOCATION_STATUSES },
          },
          select: { id: true },
        });

        if (oldAllocation) {
          await tx.allocation.update({
            where: { id: oldAllocation.id },
            data: { returnedAt: new Date(), status: "RETURNED" },
          });
        }

        await tx.allocation.create({
          data: {
            assetId: transfer.assetId,
            employeeId: transfer.toEmployeeId,
            departmentId: transfer.toDepartmentId,
            allocatedAt: new Date(),
            expectedReturnDate: null,
            status: "ACTIVE",
          },
        });

        await tx.transferRequest.update({
          where: { id },
          data: { approvedById: session.userId, status: "COMPLETED" },
        });

        await tx.activityLog.create({
          data: {
            userId: session.userId,
            action: "TRANSFER_APPROVED",
            entityType: "TRANSFER_REQUEST",
            entityId: id,
            createdAt: new Date(),
          },
        });
      });

      return NextResponse.json({
        message: "Transfer approved and the asset reassigned.",
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "TransferRequest" WHERE id = ${id} FOR UPDATE`;

      const transfer = await tx.transferRequest.findUnique({
        where: { id },
        select: { id: true, status: true },
      });

      if (!transfer) {
        throw httpError(404, "Transfer request not found.");
      }
      if (transfer.status !== "REQUESTED") {
        throw httpError(409, "This request has already been actioned.");
      }

      await tx.transferRequest.update({
        where: { id },
        data: { status: "REJECTED" },
      });

      await tx.activityLog.create({
        data: {
          userId: session.userId,
          action: "TRANSFER_REJECTED",
          entityType: "TRANSFER_REQUEST",
          entityId: id,
          createdAt: new Date(),
        },
      });
    });

    return NextResponse.json({ message: "Transfer request rejected." });
  } catch (error) {
    if (error && error.status) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Unable to update the transfer request." },
      { status: 500 }
    );
  }
}