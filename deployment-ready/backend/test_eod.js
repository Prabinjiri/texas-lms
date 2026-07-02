const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function generateEodReport() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  console.log("Fetching calls today...");
  const callsToday = await prisma.callCenterCall.findMany({
    where: { callDate: { gte: today, lt: tomorrow } },
  });

  const uniqueLeads = new Set();
  let firstTimeCalls = 0;
  let repeatCalls = 0;
  let receivedCalls = 0;
  let notReceivedCalls = 0;

  const agentStats = {};
  const sentimentStats = { positive: 0, neutral: 0, negative: 0 };

  console.log(`Processing ${callsToday.length} calls...`);
  // Group counts to avoid individual queries per call
  const uniqueStudentNumbers = [...new Set(callsToday.map(c => c.studentNumber))];
  const previousCallCounts = await prisma.callCenterCall.groupBy({
    by: ['studentNumber'],
    where: {
      studentNumber: { in: uniqueStudentNumbers },
      callDate: { lt: today }
    },
    _count: true
  });
  const prevCountMap = {};
  previousCallCounts.forEach(c => prevCountMap[c.studentNumber] = c._count);

  for (const call of callsToday) {
    uniqueLeads.add(call.studentNumber);

    const isReceived = call.callStatus && !['call not received', 'no answer', 'busy'].includes(call.callStatus.trim().toLowerCase());
    if (isReceived) receivedCalls++;
    else notReceivedCalls++;

    const agent = call.agentName || 'Unknown';
    if (!agentStats[agent]) agentStats[agent] = { agent, totalCalls: 0, connectedCalls: 0, visitsBooked: 0 };
    agentStats[agent].totalCalls++;
    if (isReceived) agentStats[agent].connectedCalls++;

    if (call.sentimentLabel) {
      sentimentStats[call.sentimentLabel.toLowerCase()] = (sentimentStats[call.sentimentLabel.toLowerCase()] || 0) + 1;
    }

    if (!prevCountMap[call.studentNumber]) firstTimeCalls++;
    else repeatCalls++;
  }

  console.log("Fetching visits today...");
  const visitsToday = await prisma.studentVisit.findMany({
    where: { visitDate: { gte: today, lt: tomorrow } }
  });
  const visitLocations = { TIC: 0, TCMIT: 0, SOBM: 0, Other: 0 };
  visitsToday.forEach(v => {
    const loc = v.visitLocation || 'Other';
    if (visitLocations[loc] !== undefined) visitLocations[loc]++;
    else visitLocations.Other++;
    
    const agent = v.addedBy;
    if (agent && agentStats[agent]) agentStats[agent].visitsBooked++;
  });

  console.log("Fetching leads today...");
  const leadsToday = await prisma.student.findMany({
    where: { entryDate: { gte: today, lt: tomorrow } },
    select: { source: true }
  });
  const sourceBreakdown = {};
  leadsToday.forEach(l => {
    const src = l.source || 'Unknown';
    sourceBreakdown[src] = (sourceBreakdown[src] || 0) + 1;
  });

  console.log("Fetching lookaheads...");
  const followUpsLookahead = await prisma.student.findMany({
    where: {
      nextFollowUpDate: { gte: today, lt: nextWeek },
      isDeleted: false
    },
    select: { studentNumber: true, fullName: true, phoneNumber: true, nextFollowUpDate: true, assignedCallCenter: true, councelorName: true }
  });

  const visitsLookahead = await prisma.student.findMany({
    where: {
      plannedVisitDate: { gte: today, lt: nextWeek },
      isDeleted: false
    },
    select: { studentNumber: true, fullName: true, phoneNumber: true, plannedVisitDate: true, assignedCallCenter: true, councelorName: true }
  });

  const report = {
    volume: {
      totalCalls: callsToday.length,
      uniqueLeads: uniqueLeads.size,
      receivedCalls,
      notReceivedCalls,
      firstTimeCalls,
      repeatCalls
    },
    agentLeaderboard: Object.values(agentStats),
    sentimentStats,
    visitorsToday: visitLocations,
    leadsCapturedToday: sourceBreakdown,
    lookahead: {
      followUps: followUpsLookahead.length,
      visits: visitsLookahead.length
    }
  };
  
  return report;
}

generateEodReport()
  .then(res => console.log(JSON.stringify(res, null, 2)))
  .catch(console.error)
  .finally(() => prisma.$disconnect());
