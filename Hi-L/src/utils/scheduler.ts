import { Settings, Subject, ReviewEvent } from '@/types';
import { addDays, differenceInDays, format, parseISO } from 'date-fns';

export function generateInitialSchedule(
  subjects: Subject[],
  settings: Settings,
  preExistingEvents: ReviewEvent[] = []
): ReviewEvent[] {
  const { startDate, endDate, dailySubjectLimit, subjectPriorities, weightRules, pauseIntervals } =
    settings;
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const totalDays = differenceInDays(end, start) + 1;

  const events: ReviewEvent[] = [...preExistingEvents];

  const frequencyMap: Record<string, number> = {
    'every-day': 1,
    'every-2-days': 2,
    'every-3-days': 3,
    'once-a-week': 7,
  };

  // Rotation Queue
  let rotationQueue: Subject[] = [];
  if (subjectPriorities && subjectPriorities.length > 0) {
    subjectPriorities.forEach((pid) => {
      const sub = subjects.find((s) => s.id === pid);
      if (sub) rotationQueue.push(sub);
    });
    subjects.forEach((sub) => {
      if (!rotationQueue.find((s) => s.id === sub.id)) {
        rotationQueue.push(sub);
      }
    });
  } else {
    rotationQueue = [...subjects];
  }

  let queueIds = Array.from(new Set(rotationQueue.map((s) => s.id)));
  if (queueIds.length === 0) return [];

  const rawDays = settings.studyDays ?? [0, 1, 2, 3, 4, 5, 6];
  const allowedDays = Array.isArray(rawDays) ? rawDays.map(Number) : [0, 1, 2, 3, 4, 5, 6];

  const schedulableDates: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    const currentDate = addDays(start, i);
    const dayOfWeek = currentDate.getDay();
    const isOffDay = !allowedDays.includes(dayOfWeek);
    const isPaused = (pauseIntervals || []).some((interval) => {
      const pStart = parseISO(interval.startDate);
      const pEnd = parseISO(interval.endDate);
      return currentDate >= pStart && currentDate <= pEnd;
    });

    if (!isOffDay && !isPaused) {
      schedulableDates.push(format(currentDate, 'yyyy-MM-dd'));
    }
  }

  const schedulableDateIndex: Record<string, number> = {};
  schedulableDates.forEach((d, i) => {
    schedulableDateIndex[d] = i;
  });

  let rotationIndex = 0;

  const normalizeDate = (d: string) => d.split('T')[0];
  const getEventsForDay = (dateStr: string) =>
    events.filter((e) => normalizeDate(e.originalDate) === normalizeDate(dateStr));
  const getStudyPlansForDay = (dateStr: string) =>
    getEventsForDay(dateStr).filter((e) => e.sessionId.startsWith('init-'));
  const isDayFull = (dateStr: string) => getStudyPlansForDay(dateStr).length >= dailySubjectLimit;

  for (const dateStr of schedulableDates) {
    const currentDate = parseISO(dateStr);
    const currentIdx = schedulableDateIndex[dateStr];

    const priorityCandidates: string[] = [];
    const activeRules = (weightRules || []).filter((rule) => {
      const ruleStart = parseISO(rule.startDate);
      const ruleEnd = parseISO(rule.endDate);
      return currentDate >= ruleStart && currentDate <= ruleEnd;
    });

    activeRules.forEach((rule) => {
      const interval = frequencyMap[rule.frequency] || 1;
      const ruleStartStr = rule.startDate.split('T')[0];
      let ruleStartIdx = schedulableDateIndex[ruleStartStr];
      if (ruleStartIdx === undefined) {
        ruleStartIdx = schedulableDates.findIndex((d) => d >= ruleStartStr);
        if (ruleStartIdx === -1) return;
      }
      const studyDayDiff = currentIdx - ruleStartIdx;

      if (studyDayDiff >= 0 && studyDayDiff % interval === 0) {
        priorityCandidates.push(rule.subjectId);
      }
    });

    priorityCandidates.forEach((subId) => {
      if (!getStudyPlansForDay(dateStr).some((e) => e.subjectId === subId)) {
        events.push({
          id: `${Date.now()}-${Math.random()}`,
          sessionId: `init-rule-${dateStr}-${subId}`,
          subjectId: subId,
          originalDate: dateStr,
          status: 'pending',
          type: 'fixed',
          title: `Study: ${subjects.find((s) => s.id === subId)?.name}`,
        });
      }
    });

    const subjectsWithActiveRules = activeRules.map((r) => r.subjectId);
    let attempts = 0;
    const initialQueueLen = queueIds.length;

    while (!isDayFull(dateStr) && attempts < initialQueueLen * 2) {
      const candidateId = queueIds[rotationIndex % queueIds.length];
      if (!candidateId) break;

      const isScheduled = getStudyPlansForDay(dateStr).some((e) => e.subjectId === candidateId);
      const hasRule = subjectsWithActiveRules.includes(candidateId);

      if (!isScheduled && !hasRule) {
        events.push({
          id: `${Date.now()}-${Math.random()}`,
          sessionId: `init-rot-${dateStr}-${candidateId}`,
          subjectId: candidateId,
          originalDate: dateStr,
          status: 'pending',
          type: 'standard',
          title: `Study: ${subjects.find((s) => s.id === candidateId)?.name}`,
        });
        rotationIndex++;
        attempts = 0;
      } else {
        rotationIndex++;
        attempts++;
      }
    }
  }

  const preExistingIds = new Set(preExistingEvents.map((e) => e.id));
  return events.filter((e) => !preExistingIds.has(e.id));
}
