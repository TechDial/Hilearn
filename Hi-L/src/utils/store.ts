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
import { supabase } from './supabaseClient';
import { useLanguageStore } from './i18n';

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
  updateSettings: (settings: Partial<Settings>) => Promise<void>;
  addSubject: (subject: Subject) => Promise<void>;
  updateSubject: (id: string, updates: Partial<Subject>) => Promise<void>;
  removeSubject: (id: string) => Promise<void>;
  reorderSubjects: (orderedIds: string[]) => Promise<void>;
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
  }) => Promise<void>;
  updateSession: (id: string, updates: Partial<StudySession>) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  setReviews: (reviews: ReviewEvent[]) => Promise<void>;
  updateReview: (id: string, updates: Partial<ReviewEvent>) => Promise<void>;
  addReview: (review: ReviewEvent) => Promise<void>;
  removeReview: (id: string) => Promise<void>;
  completeReview: (
    reviewId: string,
    performance?: { total: number; correct: number },
    tags?: string[]
  ) => Promise<void>;
  skipReview: (reviewId: string) => Promise<void>;
  rescheduleReview: (reviewId: string, newDate: string) => Promise<void>;
  addWeightRule: (rule: WeightRule) => Promise<void>;
  updateWeightRule: (id: string, updates: Partial<WeightRule>) => Promise<void>;
  removeWeightRule: (id: string) => Promise<void>;
  addPauseInterval: (interval: PauseInterval) => Promise<void>;
  updatePauseInterval: (id: string, updates: Partial<PauseInterval>) => Promise<void>;
  removePauseInterval: (id: string) => Promise<void>;
  completeSetup: (subjects: Subject[], settings: Settings, initialSchedule: ReviewEvent[]) => Promise<void>;
  resetApp: () => Promise<void>;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      subjects: [],
      settings: DEFAULT_SETTINGS,
      sessions: [],
      reviews: [],
      setupCompleted: false,

      updateSettings: async (newSettings) => {
        set((state) => ({ settings: { ...state.settings, ...newSettings } }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const state = get();
          await supabase.from('profiles').upsert({
            id: session.user.id,
            user_name: state.settings.userName,
            start_date: state.settings.startDate,
            end_date: state.settings.endDate,
            daily_subject_limit: state.settings.dailySubjectLimit,
            study_days: state.settings.studyDays,
            review_any_day: state.settings.reviewAnyDay,
            language: useLanguageStore.getState().language,
          });
        }
      },

      addSubject: async (subject) => {
        set((state) => ({ subjects: [...state.subjects, subject] }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('subjects').insert({
            id: subject.id,
            user_id: session.user.id,
            name: subject.name,
            color: subject.color,
          });
        }
      },

      updateSubject: async (id, updates) => {
        set((state) => ({
          subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('subjects').update({
            name: updates.name,
            color: updates.color,
          }).eq('id', id);
        }
      },

      removeSubject: async (id) => {
        set((state) => ({
          subjects: state.subjects.filter((s) => s.id !== id),
          reviews: state.reviews.filter((r) => r.subjectId !== id),
          sessions: state.sessions.filter((s) => s.subjectId !== id),
          settings: {
            ...state.settings,
            weightRules: (state.settings.weightRules || []).filter((r) => r.subjectId !== id),
            subjectPriorities: (state.settings.subjectPriorities || []).filter((p) => p !== id),
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('subjects').delete().eq('id', id);
        }
      },

      reorderSubjects: async (orderedIds) => {
        set((state) => ({
          subjects: orderedIds
            .map((id) => state.subjects.find((s) => s.id === id))
            .filter(Boolean) as Subject[],
          settings: { ...state.settings, subjectPriorities: orderedIds },
        }));
        // Note: ordering in Supabase profiles is stored in settings preferences if needed.
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('profiles').update({
            updated_at: new Date().toISOString()
          }).eq('id', session.user.id);
        }
      },

      addSession: async (data) => {
        const today = format(new Date(), 'yyyy-MM-dd');
        const sessionDate = data.date || today;
        const newSessionId = uid();
        
        const state = get();
        const session: StudySession = {
          id: newSessionId,
          subjectId: data.subjectId,
          topic: data.topic,
          type: data.type,
          date: sessionDate,
          stats: data.stats,
          duration: data.duration,
          tags: data.tags || [],
          associatedReviewIds: [],
        };

        const newReviews = generateReviewsForSession(session, state.reviews);
        let updatedReviews = [...state.reviews];
        if (data.planReviewId) {
          updatedReviews = updatedReviews.map((r) =>
            r.id === data.planReviewId
              ? { ...r, status: 'completed' as const, actualDate: today }
              : r
          );
        } else {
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

        const { data: { session: userSession } } = await supabase.auth.getSession();
        if (userSession) {
          // 1. Insert session
          await supabase.from('sessions').insert({
            id: sessionWithReviews.id,
            user_id: userSession.user.id,
            subject_id: sessionWithReviews.subjectId,
            topic: sessionWithReviews.topic,
            type: sessionWithReviews.type,
            date: sessionWithReviews.date,
            duration: sessionWithReviews.duration,
            stats: sessionWithReviews.stats,
            tags: sessionWithReviews.tags,
            associated_review_ids: sessionWithReviews.associatedReviewIds,
          });

          // 2. Insert new reviews
          const reviewsToInsert = newReviews.map(r => ({
            id: r.id,
            user_id: userSession.user.id,
            subject_id: r.subjectId,
            session_id: r.sessionId,
            status: r.status,
            original_date: r.originalDate,
            actual_date: r.actualDate,
            title: r.title,
          }));
          if (reviewsToInsert.length > 0) {
            await supabase.from('reviews').insert(reviewsToInsert);
          }

          // 3. Update existing plan review status in Supabase if completed
          if (data.planReviewId) {
            await supabase.from('reviews').update({
              status: 'completed',
              actual_date: today
            }).eq('id', data.planReviewId);
          }
        }
      },

      updateSession: async (id, updates) => {
        set((state) => ({
          sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('sessions').update({
            topic: updates.topic,
            type: updates.type,
            date: updates.date,
            duration: updates.duration,
            stats: updates.stats,
            tags: updates.tags,
          }).eq('id', id);
        }
      },

      removeSession: async (id) => {
        const state = get();
        const session = state.sessions.find((s) => s.id === id);
        const idsToRemove = new Set(session?.associatedReviewIds || []);

        set({
          sessions: state.sessions.filter((s) => s.id !== id),
          reviews: state.reviews.filter(
            (r) => !idsToRemove.has(r.id) || r.status === 'completed'
          ),
        });

        const { data: { session: userSession } } = await supabase.auth.getSession();
        if (userSession) {
          await supabase.from('sessions').delete().eq('id', id);
        }
      },

      setReviews: async (reviews) => {
        set({ reviews });
      },

      updateReview: async (id, updates) => {
        set((state) => ({
          reviews: state.reviews.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('reviews').update({
            status: updates.status,
            original_date: updates.originalDate,
            actual_date: updates.actualDate,
            title: updates.title,
          }).eq('id', id);
        }
      },

      addReview: async (review) => {
        set((state) => ({ reviews: [...state.reviews, review] }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('reviews').insert({
            id: review.id,
            user_id: session.user.id,
            subject_id: review.subjectId,
            session_id: review.sessionId,
            status: review.status,
            original_date: review.originalDate,
            actual_date: review.actualDate,
            title: review.title,
          });
        }
      },

      removeReview: async (id) => {
        set((state) => ({ reviews: state.reviews.filter((r) => r.id !== id) }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('reviews').delete().eq('id', id);
        }
      },

      completeReview: async (reviewId, performance, tags) => {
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

        const { data: { session: userSession } } = await supabase.auth.getSession();
        if (userSession) {
          await supabase.from('reviews').update({
            status: 'completed',
            actual_date: today,
          }).eq('id', reviewId);
        }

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

            if (userSession) {
              const reviewsToInsert = nextReviews.map(r => ({
                id: r.id,
                user_id: userSession.user.id,
                subject_id: r.subjectId,
                session_id: r.sessionId,
                status: r.status,
                original_date: r.originalDate,
                title: r.title,
              }));
              if (reviewsToInsert.length > 0) {
                await supabase.from('reviews').insert(reviewsToInsert);
              }
            }
            return;
          }
        }
        set({ reviews: updatedReviews });
      },

      skipReview: async (reviewId) => {
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId ? { ...r, status: 'skipped' as const } : r
          ),
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('reviews').update({
            status: 'skipped'
          }).eq('id', reviewId);
        }
      },

      rescheduleReview: async (reviewId, newDate) => {
        set((state) => ({
          reviews: state.reviews.map((r) =>
            r.id === reviewId ? { ...r, originalDate: newDate } : r
          ),
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('reviews').update({
            original_date: newDate
          }).eq('id', reviewId);
        }
      },

      addWeightRule: async (rule) => {
        set((state) => ({
          settings: {
            ...state.settings,
            weightRules: [...(state.settings.weightRules || []), rule],
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('weight_rules').insert({
            id: rule.id,
            user_id: session.user.id,
            subject_id: rule.subjectId,
            frequency: rule.frequency,
            start_date: rule.startDate,
            end_date: rule.endDate,
          });
        }
      },

      updateWeightRule: async (id, updates) => {
        set((state) => ({
          settings: {
            ...state.settings,
            weightRules: (state.settings.weightRules || []).map((r) =>
              r.id === id ? { ...r, ...updates } : r
            ),
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('weight_rules').update({
            frequency: updates.frequency,
            start_date: updates.startDate,
            end_date: updates.endDate,
          }).eq('id', id);
        }
      },

      removeWeightRule: async (id) => {
        set((state) => ({
          settings: {
            ...state.settings,
            weightRules: (state.settings.weightRules || []).filter((r) => r.id !== id),
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('weight_rules').delete().eq('id', id);
        }
      },

      addPauseInterval: async (interval) => {
        set((state) => ({
          settings: {
            ...state.settings,
            pauseIntervals: [...(state.settings.pauseIntervals || []), interval],
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('pause_intervals').insert({
            id: interval.id,
            user_id: session.user.id,
            subject_id: interval.id, // linked default
            reason: interval.reason,
            strategy: interval.strategy,
            start_date: interval.startDate,
            end_date: interval.endDate,
          });
        }
      },

      updatePauseInterval: async (id, updates) => {
        set((state) => ({
          settings: {
            ...state.settings,
            pauseIntervals: (state.settings.pauseIntervals || []).map((p) =>
              p.id === id ? { ...p, ...updates } : p
            ),
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('pause_intervals').update({
            reason: updates.reason,
            strategy: updates.strategy,
            start_date: updates.startDate,
            end_date: updates.endDate,
          }).eq('id', id);
        }
      },

      removePauseInterval: async (id) => {
        set((state) => ({
          settings: {
            ...state.settings,
            pauseIntervals: (state.settings.pauseIntervals || []).filter((p) => p.id !== id),
          },
        }));
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await supabase.from('pause_intervals').delete().eq('id', id);
        }
      },

      completeSetup: async (subjects, settings, initialSchedule) => {
        set({ subjects, settings, reviews: initialSchedule, sessions: [], setupCompleted: true });
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await syncAllToSupabase(session.user.id);
        }
      },

      resetApp: async () => {
        set({
          subjects: [],
          settings: DEFAULT_SETTINGS,
          sessions: [],
          reviews: [],
          setupCompleted: false,
        });
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          // Clear Supabase data as well
          const userId = session.user.id;
          await supabase.from('profiles').delete().eq('id', userId);
          await supabase.from('subjects').delete().eq('user_id', userId);
          await supabase.from('sessions').delete().eq('user_id', userId);
          await supabase.from('reviews').delete().eq('user_id', userId);
          await supabase.from('weight_rules').delete().eq('user_id', userId);
          await supabase.from('pause_intervals').delete().eq('user_id', userId);
        }
      },
    }),
    {
      name: 'raylene-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// ==========================================
// SUPABASE DATA SYNC UTILITIES
// ==========================================

export const syncFromSupabase = async (userId: string) => {
  try {
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', userId).single();
    const { data: subjects } = await supabase.from('subjects').select('*').eq('user_id', userId);
    const { data: sessions } = await supabase.from('sessions').select('*').eq('user_id', userId);
    const { data: reviews } = await supabase.from('reviews').select('*').eq('user_id', userId);
    const { data: weightRules } = await supabase.from('weight_rules').select('*').eq('user_id', userId);
    const { data: pauseIntervals } = await supabase.from('pause_intervals').select('*').eq('user_id', userId);

    if (profile) {
      if (profile.language) {
        useLanguageStore.getState().setLanguage(profile.language as any);
      }

      const mappedSubjects: Subject[] = (subjects || []).map(s => ({
        id: s.id,
        name: s.name,
        color: s.color,
      }));

      const mappedSessions: StudySession[] = (sessions || []).map(s => ({
        id: s.id,
        subjectId: s.subject_id,
        topic: s.topic,
        type: s.type,
        date: s.date,
        duration: s.duration || undefined,
        stats: s.stats || undefined,
        notes: s.notes || undefined,
        tags: s.tags || [],
        associatedReviewIds: s.associated_review_ids || [],
      }));

      const mappedReviews: ReviewEvent[] = (reviews || []).map(r => ({
        id: r.id,
        sessionId: r.session_id,
        subjectId: r.subject_id,
        originalDate: r.original_date,
        actualDate: r.actual_date || undefined,
        status: r.status as any,
        type: 'standard',
        title: r.title,
      }));

      const mappedWeightRules: WeightRule[] = (weightRules || []).map(r => ({
        id: r.id,
        subjectId: r.subject_id,
        startDate: r.start_date,
        endDate: r.end_date,
        frequency: r.frequency as any,
      }));

      const mappedPauseIntervals: PauseInterval[] = (pauseIntervals || []).map(i => ({
        id: i.id,
        startDate: i.start_date,
        endDate: i.end_date,
        reason: i.reason || undefined,
        strategy: i.strategy as any,
      }));

      useStore.setState({
        subjects: mappedSubjects,
        sessions: mappedSessions,
        reviews: mappedReviews,
        setupCompleted: true,
        settings: {
          userName: profile.user_name || '',
          startDate: profile.start_date,
          endDate: profile.end_date,
          dailySubjectLimit: profile.daily_subject_limit,
          studyDays: profile.study_days,
          reviewAnyDay: profile.review_any_day,
          weightRules: mappedWeightRules as any,
          pauseIntervals: mappedPauseIntervals,
          subjectWeights: {},
          subjectPriorities: [],
          tags: [],
          topics: [],
        }
      });
    }
  } catch (error) {
    console.error('Error syncing from Supabase:', error);
  }
};

export const syncAllToSupabase = async (userId: string) => {
  try {
    const state = useStore.getState();

    // 1. Profile
    await supabase.from('profiles').upsert({
      id: userId,
      user_name: state.settings.userName,
      start_date: state.settings.startDate,
      end_date: state.settings.endDate,
      daily_subject_limit: state.settings.dailySubjectLimit,
      study_days: state.settings.studyDays,
      review_any_day: state.settings.reviewAnyDay,
      language: useLanguageStore.getState().language,
    });

    // 2. Subjects
    if (state.subjects.length > 0) {
      const subjectsToInsert = state.subjects.map(s => ({
        id: s.id,
        user_id: userId,
        name: s.name,
        color: s.color,
      }));
      await supabase.from('subjects').upsert(subjectsToInsert);
    }

    // 3. Sessions
    if (state.sessions.length > 0) {
      const sessionsToInsert = state.sessions.map(s => ({
        id: s.id,
        user_id: userId,
        subject_id: s.subjectId,
        topic: s.topic,
        type: s.type,
        date: s.date,
        duration: s.duration || null,
        stats: s.stats || null,
        notes: s.notes || null,
        tags: s.tags,
        associated_review_ids: s.associatedReviewIds,
      }));
      await supabase.from('sessions').upsert(sessionsToInsert);
    }

    // 4. Reviews
    if (state.reviews.length > 0) {
      const reviewsToInsert = state.reviews.map(r => ({
        id: r.id,
        user_id: userId,
        subject_id: r.subjectId,
        session_id: r.sessionId,
        status: r.status,
        original_date: r.originalDate,
        actual_date: r.actualDate || null,
        title: r.title,
      }));
      await supabase.from('reviews').upsert(reviewsToInsert);
    }

    // 5. Weight Rules
    const weightRules = state.settings.weightRules || [];
    if (weightRules.length > 0) {
      const rulesToInsert = weightRules.map(r => ({
        id: r.id,
        user_id: userId,
        subject_id: r.subjectId,
        frequency: r.frequency,
        start_date: r.startDate,
        end_date: r.endDate,
      }));
      await supabase.from('weight_rules').upsert(rulesToInsert);
    }

    // 6. Pause Intervals
    const pauseIntervals = state.settings.pauseIntervals || [];
    if (pauseIntervals.length > 0) {
      const intervalsToInsert = pauseIntervals.map(i => ({
        id: i.id,
        user_id: userId,
        subject_id: i.id, // mapped
        reason: i.reason || null,
        strategy: i.strategy,
        start_date: i.startDate,
        end_date: i.endDate,
      }));
      await supabase.from('pause_intervals').upsert(intervalsToInsert);
    }
  } catch (error) {
    console.error('Error syncing to Supabase:', error);
  }
};

export const handleAuthSync = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const userId = session.user.id;

  // Check if there are any subjects in Supabase for this user
  const { count } = await supabase
    .from('subjects')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (count && count > 0) {
    await syncFromSupabase(userId);
  } else {
    await syncAllToSupabase(userId);
  }
};
