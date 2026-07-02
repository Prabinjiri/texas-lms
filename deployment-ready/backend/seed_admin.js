const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const adminRole = await prisma.role.upsert({
    where: { id: 1 },
    update: {},
    create: {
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
      password: 'password123',
      fullName: 'Administrator',
      roleString: 'Admin',
      roleId: adminRole.id,
    },
  });
  console.log("Created admin user:", admin.username);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
