import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "System Administrator";

  if (!username || !password || password.length < 12) {
    throw new Error(
      "Set ADMIN_USERNAME and ADMIN_PASSWORD (minimum 12 characters)"
    );
  }

  const role = await prisma.role.findUnique({
    where: { name: "SUPER_ADMIN" }
  });

  if (!role) {
    throw new Error("SUPER_ADMIN role not found. Run the role seed first.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { username },
    update: {},
    create: {
      name,
      username,
      passwordHash,
      roles: {
        create: {
          roleId: role.id
        }
      }
    }
  });

  console.log("Administrator account ready:", user.username);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });