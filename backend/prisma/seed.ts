import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const roles = [
  {
    name: "SUPER_ADMIN",
    description: "Full system access"
  },
  {
    name: "ADMIN",
    description: "Warehouse configuration and user management"
  },
  {
    name: "WAREHOUSE_MANAGER",
    description: "Warehouse operational management"
  },
  {
    name: "OPERATOR",
    description: "Storage assignments and movements"
  },
  {
    name: "VIEWER",
    description: "Read-only system access"
  }
];

const permissionGroups: Record<string, string[]> = {
  SUPER_ADMIN: ["*"],

  ADMIN: [
    "user.read",
    "user.create",
    "user.update",
    "role.read",
    "warehouse.read",
    "warehouse.create",
    "warehouse.update",
    "zone.read",
    "zone.create",
    "zone.update",
    "slot.read",
    "slot.create",
    "slot.update",
    "storage.read",
    "report.read",
    "audit.read",
    "erp.read"
  ],

  WAREHOUSE_MANAGER: [
    "warehouse.read",
    "zone.read",
    "slot.read",
    "slot.update",
    "storage.read",
    "storage.assign",
    "storage.relocate",
    "storage.pick",
    "container.read",
    "container.pick",
    "report.read"
  ],

  OPERATOR: [
    "warehouse.read",
    "zone.read",
    "slot.read",
    "storage.read",
    "storage.assign",
    "storage.relocate",
    "storage.pick",
    "container.read",
    "container.pick"
  ],

  VIEWER: [
    "warehouse.read",
    "zone.read",
    "slot.read",
    "storage.read",
    "container.read",
    "report.read"
  ]
};

async function main() {
  const permissions = [
    ...new Set(
      Object.values(permissionGroups)
        .flat()
        .filter((permission) => permission !== "*")
    )
  ];

  for (const permissionName of permissions) {
    await prisma.permission.upsert({
      where: { name: permissionName },
      update: {},
      create: { name: permissionName }
    });
  }

  for (const roleData of roles) {
    const role = await prisma.role.upsert({
      where: { name: roleData.name },
      update: {
        description: roleData.description
      },
      create: roleData
    });

    for (const permissionName of permissionGroups[role.name]) {
      if (permissionName === "*") continue;

      const permission = await prisma.permission.findUniqueOrThrow({
        where: { name: permissionName }
      });

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id
          }
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id
        }
      });
    }
  }

  console.log("WMS roles and permissions seeded successfully");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });