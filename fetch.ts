import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppState,
  Subject,
  Settings,
  StudySession,
  ReviewEvent,
  WeightRule,
  PauseInterval,
} from '@/types';
import { generateReviewsForSession } from './srs';
import { format } from 'date-fns';

const DEFAULT_SETTINGS: Settings = {
  userName: '',
  startDate: new Date().toISOString().split('T')[0],
  endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  dailySubjectLimit: 3,
  subjectWeights: {},
  weightRules: [],
  subjectPriorities: [],
  pauseIntervals: [],
  tags: [],
  topics: [],
  studyDays: [1, 2, 3, 4, 5],
  studyHolidays: false,
  reviewDays: undefined,
  reviewHolidays: false,
  reviewAnyDay: true,
};

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

interface StoreState extends AppState {
  updateSettings: (settings: Partial<Settings>) => void;
  addSubject: (subject: Subject) => void;
  updateSubject: (id: string, updates: Partial<Subject>) => void;
  removeSubject: (id: string) => void;
  reorderSubjects: (orderedIds: string[]) => void;
  addSession: (data: {
    subjectId: string;
    topic: string;
    type: 'theory' | 'questions';
    stats?: { total: number; correct: number };
    duration?: number;
    tags?: string[];
    notes?: string;
    date?: string;
    planReviewId?: string;
  }) => void;
  updateSession: (id: string, updates: Partial<StudySession>) => void;
  removeSession: (id: string) => void;
  setReviews: (reviews: ReviewEvent[]) => void;
  updateReview: (id: string, updates: Partial<ReviewEvent>) => void;
  addReview: (review: ReviewEvent) => void;
  removeReview: (id: string) => void;
  completeReview: (
    reviewId: string,
    performance?: { total: number; correct: number },
    tags?: string[]
  ) => void;
  skipReview: (reviewId: string) => void;
  rescheduleReview: (reviewId: string, newDate: string) => void;
  addWeightRule: (rule: WeightRule) => void;
  updateWeightRule: (id: string, updates: Partial<WeightRule>) => void;
  removeWeightRule: (id: string) => void;
  addPauseInterval: (interval: PauseInterval) => void;
  updatePauseInterval: (id: string, updates: Partial<PauseInterval>) => void;
  removePauseInterval: (id: string) => void;
  completeSetup: (subjects: Subject[], settings: Settings, initialSchedule: ReviewEvent[]) => void;
  resetApp: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      subjects: [],
      settings: DEFAULT_SETTINGS,
      sessions: [],
      reviews: [],
      setupCompleted: false,

      updateSettings: (newSettings) =>
        set((state) => ({ settings: { ...state.settings, ...newSettings } })),

      addSubject: (subject) => set((state) => ({ subjects: [...state.subjects, subject] })),

      updateSubject: (id, updates) =>
        set((state) => ({
          subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        })),

      removeSubject: (id) =>
        set((state) => ({
          subjects: state.subjects.filter((s) => s.id !== id),
          reviews: state.reviews.filter((r) => r.subjectId !== id),
          sessions: state.sessions.filter((s) => s.subjectId !== id),
          settings: {
            ...state.settings,
            weightRules: (state.settings.weightRules || []).filter((r) => r.subjectId !== id),
            subjectPriorities: (state.settings.subjectPriorities || []).filter((p) => p !== id),
          },
        })),

      reorderSubjects: (orderedIds) =>
        set((state) => ({
          subjects: orderedIds
            .map((id) => state.subjects.find((s) => s.id === id))
            .filter(Boolean) as Subject[],
          settings: { ...state.settings, subjectPriorities: orderedIds },
        })),

      addSession: (data) => {
        const today = format(new Date(), 'yyyy-MM-dd');
        const sessionDate = data.date || today;
        const session: StudySession = {
          id: uid(),
          subjectId: data.subjectId,
          topic: data.topic,
          type: data.type,
          date: sessionDate,
          stats: data.stats,
          duration: data.duration,
          tags: data.tags || [],
          notes: data.notes,
          associatedReviewIds: [],
        };

        const state = get();
        const newReviews = generateReviewsForSession(session, state.reviews);

        // Mark the matching scheduled plan as completed if provided
        let updatedReviews = [...state.reviews];
        if (data.planReviewId) {
          updatedReviews = updatedReviews.map((r) =>
            r.id === data.planReviewId
              ? { ...r, status: 'completed' as const, actualDate: today }
              : r
          );
        } else {
          // Auto-match by subject + date
          updatedReviews = updatedReviews.map((r) => {
            const isMatch =
              r.subjectId === data.subjectId &&
              r.originalDate === sessionDate &&
              r.status === 'pending' &&
              r.sessionId.startsWith('init-');
            return isMatch ? { ...r, status: 'completed' as const, actualDate: today } : r;
          });
        }

        const sessionWithReviews = { ...session, associatedReviewIds: newReviews.map((r) => r.id) };
        set({
          sessions: [...state.sessions, sessionWithReviews],
          reviews: [...updatedReviews, ...newReviews],
        });
      },

      updateSession: (id, updates) =>
        set((state) => ({
          sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        })),

      removeSession: (id) =>
        set((state) => {
          const session = state.sessions.find((s) => s.id === id);
          const idsToRemove = new Set(session?.associatedReviewIds || []);
          return {
            sessions: state.sessions.filter((s) => s.id !== id),
            reviews: state.reviews.filter(
              (r) => !idsToRemove.has(r.id) || r.status === 'completed'
            ),
          };
        }),

      setReviews: (reviews) => set({ reviews }),

      updateReview: (id, updates) =>
        set((state) => ({
          reviews: state.reviews.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        })),

      addReview: (review) => set((state) => ({ reviews: [...state.reviews, review] })),

      removeReview: (id) => set((state) => ({ reviews: state.reviews.filter((r) => r.id !== id) })),

      completeReview: (reviewId, performance, tags) => {
        const state = get();
        const today = format(new Date(), 'yyyy-MM-dd');
        const review = state.reviews.find((r) => r.id === reviewId);
        if (!review) return;

        const updatedReviews = state.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                status: 'completed' as const,
                actualDate: today,
                performance,
                tags: tags || r.tags,
              }
            : r
        );

        const session = state.sessions.find((s) => s.id === review.sessionId);
        if (session) {
          const completedCount = updatedReviews.filter(
            (r) => r.sessionId === review.sessionId && r.status === 'completed'
          ).length;
          if (completedCount < 7) {
            const nextReviews = generateReviewsForSession(
              { ...session, date: today },
              updatedReviews.filter((r) => r.sessionId === review.sessionId)
            );
            set({ reviews: [...updatedReviews, ...nextReviews] });
            return;
          }
        }
        set({ reviews: updatedReviews });
      },

      skipReview: (reviewId) =>
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId ? { ...r, status: 'skipped' as const } : r
          ),
        })),

      rescheduleReview: (reviewId, newDate) =>
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId ? { ...r, originalDate: newDate } : r
          ),
        })),

      addWeightRule: (rule) =>
        set((state) => ({
          settings: {
            ...state.settings,
            weightRules: [...(state.settings.weightRules || []), rule],
          },
        })),

      updateWeightRule: (id, updates) =>
        set((state) => ({
          settings: {
            ...state.settings,
            weightRules: (state.settings.weightRules || []).map((r) =>
              r.id === id ? { ...r, ...updates } : r
            ),
          },
        })),

      removeWeightRule: (id) =>
        set((state) => ({
          settings: {
            ...state.settings,
            weightRules: (state.settings.weightRules || []).filter((r) => r.id !== id),
          },
        })),

      addPauseInterval: (interval) =>
        set((state) => ({
          settings: {
            ...state.settings,
            pauseIntervals: [...(state.settings.pauseIntervals || []), interval],
          },
        })),

      updatePauseInterval: (id, updates) =>
        set((state) => ({
          settings: {
            ...state.settings,
            pauseIntervals: (state.settings.pauseIntervals || []).map((p) =>
              p.id === id ? { ...p, ...updates } : p
            ),
          },
        })),

      removePauseInterval: (id) =>
        set((state) => ({
          settings: {
            ...state.settings,
            pauseIntervals: (state.settings.pauseIntervals || []).filter((p) => p.id !== id),
          },
        })),

      completeSetup: (subjects, settings, initialSchedule) =>
        set({ subjects, settings, reviews: initialSchedule, sessions: [], setupCompleted: true }),

      resetApp: () =>
        set({
          subjects: [],
          settings: DEFAULT_SETTINGS,
          sessions: [],
          reviews: [],
          setupCompleted: false,
        }),
    }),
    {
      name: 'raylene-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
