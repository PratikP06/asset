import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import { authorize } from "../../../../lib/authz";

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

export async function POST(request) {
  const { session, status } = await authorize(["ADMIN", "ASSET_MANAGER"]);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status });
  }

  try {
    const body = await request.json();
    const allocationId = body.allocationId;

    if (!allocationId) {
      return NextResponse.json(
        { error: "Missing allocation to return." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const allocation = await tx.allocation.findUnique({
        where: { id: allocationId },
        select: { id: true, assetId: true, status: true },
      });

      if (!allocation) {
        throw httpError(404, "Allocation not found.");
      }
      if (allocation.status === "RETURNED") {
        throw httpError(409, "This asset has already been returned.");
      }

      await tx.allocation.update({
        where: { id: allocationId },
        data: { returnedAt: new Date(), status: "RETURNED" },
      });

      await tx.asset.update({
        where: { id: allocation.assetId },
        data: { status: "AVAILABLE" },
      });

      await tx.activityLog.create({
        data: {
          userId: session.userId,
          action: "RETURN",
          entityType: "ALLOCATION",
          entityId: allocationId,
          createdAt: new Date(),
        },
      });
    });

    return NextResponse.json({ message: "Asset returned successfully." });
  } catch (error) {
    if (error && error.status) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Unable to return the asset." },
      { status: 500 }
    );
  }
}