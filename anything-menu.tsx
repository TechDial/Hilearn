import { addDays, parseISO, format } from 'date-fns';
import { ReviewEvent, StudySession } from '@/types';

// Standard SRS intervals in days: 1, 3, 7, 14, 30, 60, 120
const STANDARD_INTERVALS = [1, 3, 7, 14, 30, 60, 120];

export function calculateNextReviews(
  session: StudySession,
  completedCount: number = 0
): { date: string; intervalDays: number }[] {
  const baseDate = parseISO(session.date);
  const reviews: { date: string; intervalDays: number }[] = [];

  // Generate next 3 review points based on how many completed so far
  for (let i = completedCount; i < Math.min(completedCount + 3, STANDARD_INTERVALS.length); i++) {
    const intervalDays = STANDARD_INTERVALS[i];
    const reviewDate = addDays(baseDate, intervalDays);
    reviews.push({
      date: format(reviewDate, 'yyyy-MM-dd'),
      intervalDays,
    });
  }

  return reviews;
}

export function getNextReviewDate(
  session: StudySession,
  performance?: { total: number; correct: number },
  completedCount: number = 0
): string {
  const baseDate = parseISO(session.date);

  // Performance-based adjustment
  if (performance && performance.total > 0) {
    const rate = performance.correct / performance.total;

    // Poor performance: shorten interval
    if (rate < 0.5) {
      const shortenedIdx = Math.max(0, completedCount - 1);
      return format(addDays(baseDate, STANDARD_INTERVALS[shortenedIdx] || 1), 'yyyy-MM-dd');
    }

    // Great performance: lengthen interval
    if (rate >= 0.9) {
      const lengthenedIdx = Math.min(STANDARD_INTERVALS.length - 1, completedCount + 1);
      return format(addDays(baseDate, STANDARD_INTERVALS[lengthenedIdx] || 120), 'yyyy-MM-dd');
    }
  }

  // Standard interval
  const intervalDays = STANDARD_INTERVALS[Math.min(completedCount, STANDARD_INTERVALS.length - 1)];
  return format(addDays(baseDate, intervalDays), 'yyyy-MM-dd');
}

export function generateReviewsForSession(
  session: StudySession,
  existingReviews: ReviewEvent[]
): ReviewEvent[] {
  const sessionReviews = existingReviews.filter((r) => r.sessionId === session.id);
  const completedCount = sessionReviews.filter((r) => r.status === 'completed').length;
  const nextReviews = calculateNextReviews(session, completedCount);

  return nextReviews.map((r, idx) => ({
    id: `review-${session.id}-${completedCount + idx}-${Date.now()}`,
    sessionId: session.id,
    subjectId: session.subjectId,
    originalDate: r.date,
    status: 'pending' as const,
    type: 'standard' as const,
    title: `Review: ${session.topic}`,
    tags: session.tags,
  }));
}
