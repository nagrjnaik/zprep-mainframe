export type ThemeMode = 'light' | 'dark';
export type ThemeAccent = 'blue' | 'sage' | 'lavender' | 'tangerine' | 'coral' | 'slate' | 'umber';
export type HighlightAccent = 'match' | ThemeAccent;
export type FontPreset = 'editorial' | 'serif' | 'geometric' | 'console' | 'classic' | 'devcode';

export type ModuleId =
  | 'jcl'
  | 'cobol'
  | 'db2'
  | 'cics'
  | 'sql'
  | 'schedulers'
  | 'scm'
  | 'rexx';

export type Severity = 'info' | 'warning' | 'error';

export interface StudyModule {
  id: ModuleId;
  shortTitle: string;
  title: string;
  subtitle: string;
  description: string;
  iconName: string;
  accentTint: string;
  subtopics: string[];
  order: number;
}

export interface CodeSnippet {
  label: string;
  code: string;
}

export interface ReferenceCodeItem {
  code: string;
  name: string;
  detail: string;
  severity: Severity;
}

export interface InterviewQA {
  q: string;
  a: string;
}

export interface QuickNote {
  id: string;
  moduleId: ModuleId;
  subtopic: string;
  title: string;
  summary: string;
  howItWorks?: string;
  bullets: string[];
  syntax?: CodeSnippet[];
  pitfalls?: ReferenceCodeItem[];
  interviewQA?: InterviewQA[];
  tip?: string;
}

export interface Flashcard {
  id: string;
  moduleId: ModuleId;
  subtopic: string;
  tag: string;
  source: 'syllabus' | 'deep-dive';
  front: string;
  back: string;
}

export interface McqQuestion {
  id: string;
  moduleId: ModuleId;
  subtopic: string;
  source: 'syllabus' | 'deep-dive';
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface StudyContentBundle {
  schemaVersion: number;
  source: string;
  modules: StudyModule[];
  quickNotes: QuickNote[];
  flashcards: Flashcard[];
  mcqs: McqQuestion[];
}

export type CardStatus = 'new' | 'learning' | 'mastered';
export type CardRating = 'again' | 'hard' | 'good';
export type ExperienceLevel = 'starter' | 'mid' | 'senior';

export interface CardProgress {
  status: CardStatus;
  reviews: number;
  correctCount: number;
  missedCount: number;
  intervalDays: number;
  nextDueDate: string | null; // YYYY-MM-DD local date key
  needsReview: boolean;
  bookmarked: boolean;
  lastReviewedAt: string | null;
}

export interface McqProgress {
  attempts: number;
  correctCount: number;
  missedCount: number;
  lastSelectedIndex: number | null;
  intervalDays: number;
  nextDueDate: string | null; // YYYY-MM-DD local date key
  flaggedForReview: boolean;
  bookmarked: boolean;
  lastAttemptedAt: string | null;
}

export interface NoteProgress {
  read: boolean;
  markedForRevision: boolean;
  lastReadAt: string | null;
}

export interface DailyActivity {
  cardsReviewed: number;
  mcqsAnswered: number;
  mcqsCorrect: number;
}

export interface StudyStats {
  streakDays: number;
  bestStreakDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD local date key
  dailyGoal: number;
  xp: number;
  activityByDate: Record<string, DailyActivity>;
}

export interface UserProfile {
  displayName: string;
  roleTitle: string;
}

export interface AppSettings {
  themeMode: ThemeMode;
  themeAccent: ThemeAccent;
  highlightAccent: HighlightAccent;
  oledBlack: boolean;
  fontPreset: FontPreset;
  fontScale: number;
  hapticsEnabled: boolean;
  soundsEnabled: boolean;
}

export interface PersistedAppState {
  version: number;
  profile: UserProfile;
  settings: AppSettings;
  cardProgress: Record<string, CardProgress>;
  mcqProgress: Record<string, McqProgress>;
  noteProgress: Record<string, NoteProgress>;
  completedLabIds: string[];
  dailyMissionDate: string | null;
  stats: StudyStats;
}
