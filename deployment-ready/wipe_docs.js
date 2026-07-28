const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const result = await prisma.aiDocument.deleteMany({});
  console.log('Deleted documents count:', result.count);
}
main().catch(console.error).finally(() => prisma.$disconnect());
