const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.findFirst({
      where: { fullName: "pelav" },
      include: { roleRef: true }
    });
    console.log(user.fullName, user.role);

    const isRole = (role) => user.role.toLowerCase().includes(role.toLowerCase());
    const isAgentRole = isRole("agent");
    const isAdminRole = isRole("admin") || isRole("superadmin");
    const isCounselorRole = ["counselor", "counsellor"].some(role => isRole(role));

    console.log({isAgentRole, isAdminRole, isCounselorRole});

    const hasPermission = (permission) => {
        let perms = [];
        try { perms = typeof user.roleRef.permissions === 'string' ? JSON.parse(user.roleRef.permissions) : user.roleRef.permissions; } catch(e) {}
        return perms && perms.includes(permission);
    };

    const baseWhere =
      isAgentRole
        ? { OR: [{ agentSourceDetails: user.fullName }, { councelorName: user.fullName }] }
        : hasPermission('view_assigned_students')
          ? { councelorName: user.fullName }
          : {};

    const agentWhere = { ...baseWhere, isDeleted: false };
    console.log("agentWhere:", JSON.stringify(agentWhere));

    const totalLeads = await prisma.student.count({ where: agentWhere });
    console.log("Total Leads:", totalLeads);
    
  } catch(e) {
    console.error(e.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();
