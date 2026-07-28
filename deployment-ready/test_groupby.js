const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  try {
    const res = await prisma.student.groupBy({
      by: ['councelorName'],
      _count: { studentNumber: true },
      where: { zone: { name: 'Red' } }
    });
    console.log("Success:", res);
  } catch (e) {
    console.log("Error:", e.message);
  }
}
main().finally(() => prisma.$disconnect());
