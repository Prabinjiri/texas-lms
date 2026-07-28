const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const students = await prisma.student.findMany({
    take: 1,
    select: {
      studentNumber: true,
      zone: { select: { name: true, color: true } },
      _count: { select: { calls: true } }
    }
  });
  console.log(JSON.stringify(students, null, 2));
}
main().finally(() => prisma.$disconnect());
