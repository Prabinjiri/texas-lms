const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const settings = await prisma.systemSetting.findMany({
    where: { key: { startsWith: 'smtp_' } }
  });
  console.log(settings);
}

main().catch(console.error).finally(() => prisma.$disconnect());
