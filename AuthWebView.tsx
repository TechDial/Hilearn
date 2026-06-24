export interface Subject {
  id: string;
  name: string;
  color: string; // Hex color code
  defaultFrequency?: string;
}

export interface WeightRule {
  id: string;
  subjectId: string;
  startDate: string; // ISO Date (yyyy-MM-dd)
  endDate: string; // ISO Date (yyyy-MM-dd)
  frequency: 'every-day' | 'every-2-days' | 'every-3-days' | 'once-a-week';
}

export interface ReduceConfig {
  allowReviews: boolean;
  dailyLimit?: number;
  behavior?: 'shift' | 'replace';
}

export interface PauseInterval {
  id: string;
  startDate: string;
  endDate: string;
  reason?: string;
  strategy?: PauseStrategy;
  snapshot?: ReviewEvent[];
  reduceConfig?: ReduceConfig;
}

export type PauseStrategy = 'compensate' | 'extend' | 'cut' | 'skip' | 'reduce';

export interface Settings {
  userName?: string;
  startDate: string;
  endDate: string;
  dailySubjectLimit: number;
  subjectWeights: Record<string, number>;
  weightRules?: WeightRule[];
  subjectPriorities?: string[];
  pauseIntervals?: PauseInterval[];
  tags?: string[];
  topics?: string[];
  studyDays?: number[]; // 0=Sun, 6=Sat
  studyHolidays?: boolean;
  reviewDays?: number[];
  reviewHolidays?: boolean;
  reviewAnyDay?: boolean;
}

export type StudyType = 'theory' | 'questions';

export interface StudySession {
  id: string;
  subjectId: string;
  topic: string;
  date: string;
  type: StudyType;
  stats?: {
    total: number;
    correct: number;
  };
  strategy?: 'standard' | 'performance' | 'fixed';
  duration?: number;
  tags?: string[];
  notes?: string;
  associatedReviewIds: string[];
}

export type ReviewStatus = 'pending' | 'completed' | 'skipped' | 'missed';
export type ReviewRule = 'standard' | 'performance' | 'fixed';

export interface ReviewEvent {
  id: string;
  sessionId: string;
  subjectId: string;
  originalDate: string;
  actualDate?: string;
  status: ReviewStatus;
  type: ReviewRule;
  tags?: string[];
  stats?: { total: number; correct: number };
  performance?: { total: number; correct: number };
  title: string;
}

export interface AppState {
  subjects: Subject[];
  settings: Settings;
  sessions: StudySession[];
  reviews: ReviewEvent[];
  setupCompleted: boolean;
}
