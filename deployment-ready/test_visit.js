const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const statuses = await prisma.studentVisit.groupBy({
    by: ['visitStatus'],
    _count: { visitStatus: true }
  });
  console.log("Statuses:", statuses);
}
main().finally(() => prisma.$disconnect());
