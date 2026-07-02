const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const users = await prisma.user.findMany();
  console.log(users.map(u => ({ id: u.id, username: u.username, role: u.role, roleId: u.roleId })));
}
main().finally(() => prisma.$disconnect());
