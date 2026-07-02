const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding initial data...");

  // Seed default admin user
  const adminRole = await prisma.role.upsert({
    where: { name: 'Admin' },
    update: {},
    create: {
      name: 'Admin',
      description: 'Full access to all sections and settings',
      permissions: JSON.stringify([
        'view_dashboard',
        'manage_students',
        'manage_users',
        'manage_roles',
        'manage_master_data',
        'manage_reports',
        'view_assigned_students',
      ]),
    },
  });

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: 'password123', // In a real app, hash this!
      email: 'admin@texas-lms.com',
      fullName: 'Administrator',
      role: 'Admin',
      roleId: adminRole.id,
      isActive: true,
    },
  });
  
  console.log("Created Admin:", admin.username);

  // Seed default StudyProgram
  const program = await prisma.studyProgram.upsert({
    where: { id: 1 },
    update: {},
    create: { name: 'BIT' },
  });

  // Seed default Zone
  const zone = await prisma.zone.upsert({
    where: { id: 1 },
    update: {},
    create: { name: 'Green' },
  });

  // Seed default Intake
  const intake = await prisma.intake.upsert({
    where: { id: 1 },
    update: {},
    create: { name: 'Fall 2026', startDate: new Date(), endDate: new Date() },
  });

  // Seed Sample Student
  await prisma.student.upsert({
    where: { email: 'john.doe@example.com' },
    update: {},
    create: {
      fullName: 'John Doe',
      email: 'john.doe@example.com',
      phoneNumber: '9841234567',
      councelorName: 'Mr. Smith',
      studyProgramId: program.id,
      zoneId: zone.id,
      intakeId: intake.id
    }
  });

  console.log("Seeding complete!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
