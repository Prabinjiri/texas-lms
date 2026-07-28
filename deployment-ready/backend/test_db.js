const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const hotLeadsCount = await prisma.student.count({ where: { leadTier: { in: ['hot', 'Hot', 'HOT'] } } });
  console.log("Hot Leads via leadTier:", hotLeadsCount);

  const redZoneCount = await prisma.student.count({ where: { zone: { name: { in: ['red', 'Red', 'RED'] } } } });
  console.log("Hot Leads via zone.name:", redZoneCount);

  const admittedViaFlag = await prisma.student.count({ where: { isAdmitted: true } });
  console.log("Admitted via isAdmitted:", admittedViaFlag);

  const admittedViaZone = await prisma.student.count({ where: { zone: { name: { in: ['admitted', 'Admitted', 'ADMITTED'] } } } });
  console.log("Admitted via zone:", admittedViaZone);
}
main().finally(() => prisma.$disconnect());
