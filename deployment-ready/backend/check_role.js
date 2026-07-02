const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const role = await prisma.role.findUnique({
    where: { id: 32 }
  });
  console.log("Role 32 Permissions:", role ? role.permissions : "NOT FOUND");
}

main().catch(console.error).finally(() => prisma.$disconnect());
