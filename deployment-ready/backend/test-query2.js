const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const count = await prisma.student.count({
      where: {
        assignedCallCenter: 'Ramila Jirel',
        isDeleted: false
      }
    });
    console.log("Count is:", count);
  } catch(e) {
    console.error("Error:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();
