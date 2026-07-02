const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Create dummy students
  const students = [
    {
      studentNumber: 10001,
      fullName: 'John Doe',
      email: 'john@example.com',
      phoneNumber: '1234567890',
      leadTier: 'Hot',
      assignedCallCenter: 'Call Center 1',
      councelorName: 'Counselor 1',
      assignedAt: new Date(),
    },
    {
      studentNumber: 10002,
      fullName: 'Jane Smith',
      email: 'jane@example.com',
      phoneNumber: '0987654321',
      leadTier: 'Warm',
      assignedCallCenter: 'Call Center 2',
      councelorName: null,
      assignedAt: new Date(),
    },
    {
      studentNumber: 10003,
      fullName: 'Alice Johnson',
      email: 'alice@example.com',
      phoneNumber: '5551234567',
      leadTier: 'Cold',
      assignedCallCenter: null,
      councelorName: 'Counselor 2',
      assignedAt: new Date(),
    }
  ];

  for (const s of students) {
    await prisma.student.upsert({
      where: { studentNumber: s.studentNumber },
      update: s,
      create: s,
    });
  }
  console.log('Seeded 3 dummy students into the local database.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
