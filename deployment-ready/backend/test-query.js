const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const students = await prisma.student.findMany({
      where: {
        assignedCallCenter: 'Ramila Jirel',
        isDeleted: false
      },
      include: {
        calls: true,
        studyProgram: true,
        zone: true
      },
      take: 1
    });
    console.log("Success! found:", students.length);
  } catch(e) {
    console.error("Error:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();
