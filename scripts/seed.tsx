import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const department =
    (await prisma.department.findFirst({
      where: { name: "Administration" },
    })) ??
    (await prisma.department.create({
      data: {
        name: "Administration",
        status: "ACTIVE",
      },
    }));

  const password = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);

  const admin = await prisma.user.upsert({
    where: { email: process.env.SEED_ADMIN_EMAIL },
    update: {
      name: "AssetFlow Admin",
      role: "ADMIN",
      status: "ACTIVE",
      departmentId: department.id,
    },
    create: {
      name: "AssetFlow Admin",
      email: process.env.SEED_ADMIN_EMAIL,
      password,
      role: "ADMIN",
      status: "ACTIVE",
      departmentId: department.id,
    },
  });

  await prisma.department.update({
    where: { id: department.id },
    data: { headId: admin.id },
  });

  console.log(`Admin ready: ${admin.email}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());