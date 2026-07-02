const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding roles...");

  // Seed Admin role
  await prisma.role.upsert({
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
  console.log("Created Admin role.");

  // Seed Counsellor role
  await prisma.role.upsert({
    where: { name: 'Counsellor' },
    update: {},
    create: {
      name: 'Counsellor',
      description: 'Access to manage students and assignments',
      permissions: JSON.stringify([
        'view_dashboard',
        'manage_students',
        'view_assigned_students',
      ]),
    },
  });
  console.log("Created Counsellor role.");

  // Seed Call Center role
  await prisma.role.upsert({
    where: { name: 'Call Center' },
    update: {},
    create: {
      name: 'Call Center',
      description: 'Access to manage inbound/outbound student queries',
      permissions: JSON.stringify([
        'view_dashboard',
        'manage_students',
      ]),
    },
  });
  console.log("Created Call Center role.");

  console.log("Seeding roles complete!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
