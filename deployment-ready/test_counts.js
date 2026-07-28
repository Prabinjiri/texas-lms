const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const hotTiers = await prisma.student.groupBy({
    by: ["leadTier"],
    _count: { leadTier: true }
  });
  console.log("Lead Tiers:", hotTiers);

  const zones = await prisma.student.groupBy({
    by: ["zoneId"],
    _count: { zoneId: true }
  });
  
  const allZones = await prisma.zone.findMany();
  console.log("Zones:", allZones);
  console.log("Zone Counts:", zones);

  const admittedCount = await prisma.student.count({ where: { isAdmitted: true } });
  console.log("isAdmitted true:", admittedCount);
}
main().finally(() => prisma.$disconnect());
