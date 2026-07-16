import type { Exercise, ExerciseTime, Level } from './training';

export interface SessionExercise {
  exercise: Exercise;
  selectedTime: ExerciseTime;
  themeDetailCategory: string;
}

export interface DurationRange {
  minMinutes: number;
  maxMinutes: number;
  stepMinutes: number;
}

export interface SessionGenerationResult {
  exercises: SessionExercise[];
  targetDuration: number;
  actualDuration: number;
  warning: string | null;
}

export interface SessionDiagnostics {
  totalDuration: number;
  forcePowerDuration: number;
  isForcePowerOverRecommendedLimit: boolean;
  isSessionOverHardLimit: boolean;
  categories: string[];
  detailCategories: string[];
  subStructures: string[];
  highestLevel: Level | null;
}

export interface WizardSelection {
  levelChoice: Level | null;
  levels: Level[];
  structures: string[];
  subStructures: string[];
  selectedDetailCategories: string[];
}

export type MobilityPosition = 'start' | 'end';

export interface FavoriteSessionExercise {
  exerciseId: string;
  exerciseName: string;
  category: string;
  subCategory: string;
  detailCategory: string;
  level: Level;
  subStructures: string[];
  selectedTime: ExerciseTime;
}

export interface FavoriteSession {
  id: string;
  createdAt: string;
  name: string;
  totalDuration: number;
  exercises: FavoriteSessionExercise[];
}

export interface FavoriteExercise {
  id: string;
  createdAt: string;
  exerciseId: string;
  exerciseName: string;
  category: string;
  subCategory: string;
  detailCategory: string;
  level: Level;
  subStructures: string[];
  minDuration: number | null;
}

export interface FavoritesState {
  schemaVersion: 1;
  sessions: FavoriteSession[];
  exercises: FavoriteExercise[];
}

export interface TrainingPreferences {
  schemaVersion: 1;
  levelChoice: Level | null;
  structures: string[];
  subStructures: string[];
  durationMinutes: number | null;
}
