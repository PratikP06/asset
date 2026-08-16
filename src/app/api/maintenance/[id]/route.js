import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { authorize } from "../../../../lib/authz";

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

const MANAGER_ROLES = ["ADMIN", "ASSET_MANAGER"];
const VALID_ACTIONS = ["APPROVE", "REJECT", "ASSIGN", "START", "RESOLVE"];

export async function PATCH(request, { params }) {
  const { session, status } = await authorize([]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const action = body.action;

    if (!VALID_ACTIONS.includes(action)) {
      return NextResponse.json(
        { error: "Invalid action." },
        { status: 400 }
      );
    }

    const isManager = MANAGER_ROLES.includes(session.role);

    const existing = await prisma.maintenanceRequest.findUnique({
      where: { id },
      select: {
        id: true,
        assetId: true,
        status: true,
        requestedById: true,
        technicianId: true,
        asset: { select: { name: true, assetTag: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Maintenance request not found." },
        { status: 404 }
      );
    }

    if (action === "APPROVE" || action === "REJECT" || action === "ASSIGN") {
      if (!isManager) {
        return NextResponse.json(
          { error: "Only admins and asset managers can perform this action." },
          { status: 403 }
        );
      }
    } else {
      const isTechnician = existing.technicianId === session.userId;
      if (!isManager && !isTechnician) {
        return NextResponse.json(
          { error: "You are not authorized to update this request." },
          { status: 403 }
        );
      }
    }

    let technicianId = null;
    if (action === "ASSIGN") {
      technicianId = body.technicianId;
      if (!technicianId) {
        return NextResponse.json(
          { error: "Please select a technician." },
          { status: 400 }
        );
      }
      const technician = await prisma.user.findFirst({
        where: { id: technicianId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!technician) {
        return NextResponse.json(
          { error: "Selected technician is not an active user." },
          { status: 400 }
        );
      }
    }

    const fromStatus = existing.status;
    const allowedFrom = {
      APPROVE: "PENDING",
      REJECT: "PENDING",
      ASSIGN: "APPROVED",
      START: "TECHNICIAN_ASSIGNED",
      RESOLVE: "IN_PROGRESS",
    }[action];

    if (fromStatus !== allowedFrom) {
      return NextResponse.json(
        { error: `Cannot ${action.toLowerCase()} a request with status ${fromStatus.replace(/_/g, " ")}.` },
        { status: 409 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const assetName = `${existing.asset.assetTag} — ${existing.asset.name}`;
      const now = new Date();

      switch (action) {
        case "APPROVE":
          await tx.maintenanceRequest.update({
            where: { id },
            data: { status: "APPROVED" },
          });
          await tx.asset.update({
            where: { id: existing.assetId },
            data: { status: "UNDER_MAINTENANCE" },
          });
          await tx.activityLog.create({
            data: {
              userId: session.userId,
              action: "MAINTENANCE_APPROVED",
              entityType: "MAINTENANCE_REQUEST",
              entityId: id,
              createdAt: now,
            },
          });
          await tx.notification.create({
            data: {
              userId: existing.requestedById,
              message: `Your maintenance request for ${assetName} was approved.`,
              isRead: false,
              createdAt: now,
            },
          });
          break;

        case "REJECT":
          await tx.maintenanceRequest.update({
            where: { id },
            data: { status: "REJECTED" },
          });
          await tx.activityLog.create({
            data: {
              userId: session.userId,
              action: "MAINTENANCE_REJECTED",
              entityType: "MAINTENANCE_REQUEST",
              entityId: id,
              createdAt: now,
            },
          });
          await tx.notification.create({
            data: {
              userId: existing.requestedById,
              message: `Your maintenance request for ${assetName} was rejected.`,
              isRead: false,
              createdAt: now,
            },
          });
          break;

        case "ASSIGN":
          await tx.maintenanceRequest.update({
            where: { id },
            data: { status: "TECHNICIAN_ASSIGNED", technicianId },
          });
          await tx.activityLog.create({
            data: {
              userId: session.userId,
              action: "MAINTENANCE_ASSIGNED",
              entityType: "MAINTENANCE_REQUEST",
              entityId: id,
              createdAt: now,
            },
          });
          await tx.notification.create({
            data: {
              userId: technicianId,
              message: `You have been assigned to maintenance for ${assetName}.`,
              isRead: false,
              createdAt: now,
            },
          });
          break;

        case "START":
          await tx.maintenanceRequest.update({
            where: { id },
            data: { status: "IN_PROGRESS" },
          });
          await tx.activityLog.create({
            data: {
              userId: session.userId,
              action: "MAINTENANCE_IN_PROGRESS",
              entityType: "MAINTENANCE_REQUEST",
              entityId: id,
              createdAt: now,
            },
          });
          break;

        case "RESOLVE":
          await tx.maintenanceRequest.update({
            where: { id },
            data: { status: "RESOLVED", resolvedAt: now },
          });
          await tx.asset.update({
            where: { id: existing.assetId },
            data: { status: "AVAILABLE" },
          });
          await tx.activityLog.create({
            data: {
              userId: session.userId,
              action: "MAINTENANCE_RESOLVED",
              entityType: "MAINTENANCE_REQUEST",
              entityId: id,
              createdAt: now,
            },
          });
          await tx.notification.create({
            data: {
              userId: existing.requestedById,
              message: `Your maintenance request for ${assetName} was resolved.`,
              isRead: false,
              createdAt: now,
            },
          });
          break;
      }
    });

    return NextResponse.json({ message: "Maintenance request updated." });
  } catch (error) {
    if (error && error.status) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("maintenance PATCH failed:", error);
    return NextResponse.json(
      { error: "Unable to update the maintenance request." },
      { status: 500 }
    );
  }
}