const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const docs = await prisma.aiDocument.findMany({});
  console.log('Docs:', docs);
}
main().catch(console.error).finally(() => prisma.$disconnect());
