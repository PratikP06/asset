import prisma from "./prisma";

export async function logActivity({ userId, action, entityType, entityId }) {
  try {
    await prisma.activityLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        createdAt: new Date(),
      },
    });
  } catch {
    // Activity logging must never break the primary operation.
  }
}