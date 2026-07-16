export type Level = 'Débutant' | 'Intermédiaire' | 'Avancé';

export type RawNumberRange =
  | number
  | null
  | {
      min?: number | null;
      max?: number | null;
    };

export interface RawExercise {
  id: string;
  name: string;
  category: string;
  subCategory: string;
  detailCategory: string;
  groupe?: string | null;
  exerciceType: string | string[] | null;
  structure: string;
  subStructures: string | string[] | null;
  level: string;
  priority: number | null;
  series: RawNumberRange;
  restBtwSeries: number | null;
  repetitions: RawNumberRange;
  repetitionDuration: number | null;
  restBtwRepetition: number | null;
  description: string | null;
  variations: string | string[] | null;
  regulations: string | string[] | null;
}

export interface ExerciseTime {
  duration: number;
  series: number;
  repetitions: number;
  repetitionDuration: number;
  restBtwSeries: number;
  restBtwRepetition: number;
}

export interface Exercise {
  id: string;
  name: string;
  category: string;
  subCategory: string;
  detailCategory: string;
  group: string | null;
  exerciceTypes: string[];
  structure: string;
  subStructures: string[];
  level: Level;
  priority: number;
  series: RawNumberRange;
  restBtwSeries: number | null;
  repetitions: RawNumberRange;
  repetitionDuration: number | null;
  restBtwRepetition: number | null;
  description: string | null;
  variations: string | string[] | null;
  regulations: string | string[] | null;
  timesExercice: ExerciseTime[];
  source: RawExercise;
}

export type AlertCatalog = Record<string, string>;
export type HelpCatalog = Record<string, string>;
export type WarmupCatalog = Record<string, string>;
