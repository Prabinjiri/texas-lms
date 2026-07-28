const todayStr = '2026-07-23';
const visitFilter = '2026-07-14';
const visitFilterTo = '2026-07-22';

const getKathmanduDateString = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const options = { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' };
    return new Intl.DateTimeFormat('en-CA', options).format(d);
  } catch (e) {
    console.error(e);
    return '';
  }
};

const getStudentActivity = (s) => {
    let hasActivityInRange = false;
    let relevantCalls = s.calls || [];

    if (visitFilter && !['followup_today', 'this_week', 'all_upcoming'].includes(visitFilter)) {
      const checkDateInRange = (dateStr) => {
        if (!dateStr) return false;
        if (visitFilterTo) return dateStr >= visitFilter && dateStr <= visitFilterTo;
        return dateStr === visitFilter;
      };

      const eDate = getKathmanduDateString(s.entryDate);
      const pvDate = getKathmanduDateString(s.plannedVisitDate);
      const fuDate = getKathmanduDateString(s.nextFollowUpDate);
      
      const entryInRange = checkDateInRange(eDate);
      const pvInRange = checkDateInRange(pvDate);
      const fuInRange = checkDateInRange(fuDate);
      
      relevantCalls = (s.calls || []).filter(call => {
        return checkDateInRange(getKathmanduDateString(call.callDate));
      });

      hasActivityInRange = entryInRange || pvInRange || fuInRange || relevantCalls.length > 0;
    } else {
        hasActivityInRange = true;
    }

    const sortedCalls = [...relevantCalls].sort((a, b) => new Date(a.callDate) - new Date(b.callDate));
    
    return {
      hasActivityInRange,
      lastCall: sortedCalls.length > 0 ? sortedCalls[sortedCalls.length - 1] : null,
      relevantCount: sortedCalls.length
    };
};

const students = [
  {
    studentNumber: 1,
    calls: [{ callDate: '2026-07-15T10:00:00Z', callStatus: 'Call Not Received' }]
  }
];

const callStatusFilter = 'not_received';
const filtered = students.filter(s => {
        const { hasActivityInRange, lastCall, relevantCount } = getStudentActivity(s);

        if (!hasActivityInRange) return false;

        if (callStatusFilter === 'not_received') {
          if (!lastCall) return false;
          const status = (lastCall.callStatus || '').trim().toLowerCase();
          return status === 'call not received' || status === 'no answer' || status === 'busy';
        }
        return true;
});
console.log("Filtered length:", filtered.length);
