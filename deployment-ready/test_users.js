const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.groupBy({
    by: ["role"],
    _count: { role: true }
  });
  console.log("Roles:", users);
}
main().finally(() => prisma.$disconnect());
