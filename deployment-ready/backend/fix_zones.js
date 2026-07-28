const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const zones = await prisma.zone.findMany();
  for (const z of zones) {
    if (z.name !== z.name.trim()) {
      await prisma.zone.update({
        where: { id: z.id },
        data: { name: z.name.trim() }
      });
      console.log(`Updated zone ID ${z.id} from '${z.name}' to '${z.name.trim()}'`);
    }
  }
}
main().finally(() => prisma.$disconnect());
