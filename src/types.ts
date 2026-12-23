export type Language = 'en' | 'ar';
export type ThemeMode = 'dark' | 'light';

export type NavSection =
  | 'overview'
  | 'goals'
  | 'planner'
  | 'habits'
  | 'career'
  | 'projects'
  | 'finance'
  | 'health'
  | 'review'
  | 'compare'
  | 'years';

export type PeriodMode = 'year' | 'quarter' | 'month' | 'week' | 'custom' | 'all_time';

export interface PeriodFilter {
  mode: PeriodMode;
  year: number;
  quarter?: 1 | 2 | 3 | 4;
  month?: number; // 1..12
  weekAnchor?: string; // YYYY-MM-DD
  startDate?: string; // YYYY-MM-DD (for custom)
  endDate?: string; // YYYY-MM-DD (for custom)
}

export interface DateRange {
  start: string | null; // null = unbounded past (All Time)
  end: string | null; // null = unbounded future (All Time)
}

export type Priority = 'high' | 'medium' | 'low';

export type GoalCategory =
  | 'career'
  | 'finance'
  | 'health'
  | 'learning'
  | 'business'
  | 'personal'
  | 'relationships'
  | 'mindset';

export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'missed';
export type GoalHorizon = 'annual' | 'multi_year';
export type MilestoneLevel = 'quarterly' | 'monthly' | 'weekly';

export interface Milestone {
  id: string;
  title: string;
  level: MilestoneLevel;
  period: string; // e.g. '2027-Q1', '2027-01', '2027-W01' (legacy 'Q1' / 'W01' supported)
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  priority: Priority;
  startDate?: string; // YYYY-MM-DD (optional for backward compatibility)
  targetDate: string;
  horizon?: GoalHorizon; // 'annual' (default) or 'multi_year'
  year?: number; // Optional explicit planning year for annual goals
  originGoalId?: string; // Link when duplicated / carried forward from another year
  archived?: boolean;
  status: GoalStatus;
  manualProgress: number; // 0-100 used when there are no milestones
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  date: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  priority: Priority;
  category: GoalCategory;
  completed: boolean;
  completedAt?: string;
  goalId?: string;
  projectId?: string;
  createdAt: string;
}

export interface ScheduleBlock {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  title: string;
  category: GoalCategory;
  completed: boolean;
}

export interface DailyReflection {
  date: string; // YYYY-MM-DD
  mood: number; // 1-5
  energy: number; // 1-5
  gratitude: string;
  wins: string;
  challenges: string;
  tomorrowFocus: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  name: string;
  category: GoalCategory;
  cue: string;
  targetPerWeek: number; // 1-7
  logs: Record<string, boolean>; // key: YYYY-MM-DD
  archived?: boolean;
  startYear?: number;
  createdAt: string;
}

export type LearningStatus = 'not_started' | 'in_progress' | 'completed';

export interface CareerPlan {
  id: string;
  title: string;
  targetRole: string;
  horizon: string; // e.g. 'Q1 2027', '2027–2029'
  status: LearningStatus;
  progress: number; // 0-100
  notes: string;
  createdAt: string;
}

export interface RoadmapItem {
  id: string;
  track: 'financial_research' | 'english';
  phase: string;
  title: string;
  resource: string;
  status: LearningStatus;
  hoursSpent: number;
  targetHours: number;
  notes: string;
  dueDate: string;
}

export type EnglishSkill = 'reading' | 'listening' | 'speaking' | 'writing' | 'vocabulary';

export interface EnglishPracticeLog {
  id: string;
  date: string;
  skill: EnglishSkill;
  minutes: number;
  topic: string;
  notes: string;
}

export interface Course {
  id: string;
  title: string;
  provider: string;
  category: string;
  completedModules: number;
  totalModules: number;
  status: LearningStatus;
  url: string;
  notes: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  currentLevel: number; // 1-10
  targetLevel: number; // 1-10
  hoursPracticed: number;
  notes: string;
}

export type ProjectStatus = 'planning' | 'active' | 'paused' | 'completed';

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface ProjectTask {
  id: string;
  title: string;
  priority: Priority;
  dueDate: string;
  completed: boolean;
  assigneeNote: string;
}

export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  status: ProjectStatus;
  startDate?: string; // YYYY-MM-DD (supports multi-year timelines)
  targetDate: string;
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  notes: string;
  createdAt: string;
}

export type IdeaStatus = 'idea' | 'validating' | 'planned' | 'archived';

export interface BusinessIdea {
  id: string;
  title: string;
  projectTag: string;
  status: IdeaStatus;
  notes: string;
  createdAt: string;
}

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  amount: number;
  description: string;
  account: string;
  recurring: boolean;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  notes: string;
}

export type WorkoutIntensity = 'low' | 'moderate' | 'high';

export interface WorkoutLog {
  id: string;
  date: string;
  type: string;
  durationMinutes: number;
  intensity: WorkoutIntensity;
  exercises: string;
  notes: string;
}

export interface SleepLog {
  id: string;
  date: string;
  bedTime: string;
  wakeTime: string;
  hours: number;
  quality: number; // 1-5
  notes: string;
}

export type BookStatus = 'to_read' | 'reading' | 'finished';

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  pagesRead: number;
  totalPages: number;
  status: BookStatus;
  rating: number; // 0-5
  takeaways: string;
  finishedAt?: string;
}

export type RoutinePeriod = 'morning' | 'afternoon' | 'evening';

export interface RoutineItem {
  id: string;
  period: RoutinePeriod;
  title: string;
  durationMinutes: number;
  completedDates: Record<string, boolean>; // YYYY-MM-DD
}

export interface MonthlyReview {
  month: string; // 'YYYY-MM'
  score: number; // 0-10
  highlights: string;
  lowlights: string;
  lessons: string;
  nextMonthFocus: string;
  updatedAt: string;
}

export interface QuarterlyReview {
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  year?: number; // Populated in v2 (e.g. 2027)
  score: number; // 0-10
  wins: string;
  bottlenecks: string;
  lessons: string;
  nextQuarterFocus: string;
  updatedAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  date: string;
  category: GoalCategory;
  impact: string;
}

export interface LessonLearned {
  id: string;
  title: string;
  category: GoalCategory;
  takeaway: string;
  date: string;
}

export interface YearPrep {
  vision: string;
  theme: string;
  keepDoing: string;
  stopDoing: string;
  startDoing: string;
  carryOverGoals: string;
}

// Legacy alias kept for v1 backup compatibility
export type Prep2028 = YearPrep;

export interface YearWorkspace {
  year: number;
  title: string;
  theme: string;
  archived: boolean;
  createdAt: string;
}

export interface AppSettings {
  userName: string;
  language: Language;
  theme: ThemeMode;
  currency: string;
  weekStartsOn: 0 | 1 | 6; // 0 Sun, 1 Mon, 6 Sat
  englishCefrTarget: string;
}

export interface LifeOSState {
  version: number;
  lastUpdated: string;
  settings: AppSettings;
  goals: Goal[];
  tasks: Task[];
  scheduleBlocks: ScheduleBlock[];
  reflections: Record<string, DailyReflection>;
  habits: Habit[];
  careerPlans: CareerPlan[];
  roadmapItems: RoadmapItem[];
  englishLogs: EnglishPracticeLog[];
  courses: Course[];
  skills: SkillItem[];
  projects: Project[];
  businessIdeas: BusinessIdea[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  workouts: WorkoutLog[];
  sleepLogs: SleepLog[];
  books: Book[];
  routines: RoutineItem[];
  monthlyReviews: Record<string, MonthlyReview>;
  quarterlyReviews: Record<string, QuarterlyReview>; // Keyed by 'YYYY-Q1'..'YYYY-Q4' in v2 (legacy 'Q1'..'Q4' preserved if unmapped)
  achievements: Achievement[];
  lessons: LessonLearned[];
  prep2028: Prep2028; // Legacy mirror kept for backward compatibility
  yearlyPreps: Record<string, YearPrep>; // Keyed by target year string e.g. '2028', '2029'
  yearWorkspaces: Record<string, YearWorkspace>; // Keyed by year string e.g. '2027', '2028'
}
