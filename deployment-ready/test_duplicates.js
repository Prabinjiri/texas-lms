const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const allStudents = await prisma.student.count({ where: { isDeleted: false } });
  
  // Group by phone number
  const duplicates = await prisma.student.groupBy({
    by: ['phoneNumber'],
    where: { isDeleted: false },
    _count: { phoneNumber: true },
    having: { phoneNumber: { _count: { gt: 1 } } }
  });

  const duplicateCount = duplicates.length;
  console.log("Total Students:", allStudents);
  console.log("Unique Phone Numbers with duplicates:", duplicateCount);
}
main().finally(() => prisma.$disconnect());
