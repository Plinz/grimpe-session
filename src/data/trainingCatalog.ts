import { computeExerciseTimes } from '../features/exercises/exerciseTime';
import { normalizeLabel, normalizeLevel, normalizeStringArray } from '../features/exercises/normalization';
import type { Exercise, RawExercise } from '../types/training';
import { rawAlerts, rawExercises, rawHelp, rawWarmups } from './rawTrainingData';

function normalizeExercise(raw: RawExercise): Exercise {
  return {
    id: raw.id,
    name: normalizeLabel(raw.name),
    category: normalizeLabel(raw.category),
    subCategory: normalizeLabel(raw.subCategory),
    detailCategory: normalizeLabel(raw.detailCategory),
    group: normalizeLabel(raw.groupe) || null,
    exerciceTypes: normalizeStringArray(raw.exerciceType),
    structure: normalizeLabel(raw.structure),
    subStructures: normalizeStringArray(raw.subStructures),
    level: normalizeLevel(raw.level),
    priority: raw.priority ?? 99,
    series: raw.series ?? null,
    restBtwSeries: raw.restBtwSeries ?? null,
    repetitions: raw.repetitions ?? null,
    repetitionDuration: raw.repetitionDuration ?? null,
    restBtwRepetition: raw.restBtwRepetition ?? null,
    description: raw.description ?? null,
    variations: raw.variations ?? null,
    regulations: raw.regulations ?? null,
    timesExercice: computeExerciseTimes(raw),
    source: raw,
  };
}

const normalizedExercises = rawExercises.map(normalizeExercise);
const exercises = normalizedExercises.filter((exercise) => exercise.timesExercice.length > 0);

export const trainingCatalog = {
  exercises,
  alerts: rawAlerts,
  help: rawHelp,
  warmups: rawWarmups,
};

export const catalogStats = {
  rawExerciseCount: rawExercises.length,
  exerciseCount: trainingCatalog.exercises.length,
  rejectedExerciseCount: normalizedExercises.length - trainingCatalog.exercises.length,
  categoryCount: new Set(trainingCatalog.exercises.map((exercise) => exercise.category)).size,
  subStructureCount: new Set(trainingCatalog.exercises.flatMap((exercise) => exercise.subStructures)).size,
  alertCount: Object.keys(trainingCatalog.alerts).length,
  warmupCount: Object.keys(trainingCatalog.warmups).length,
  exercisesWithoutDuration: trainingCatalog.exercises.filter((exercise) => exercise.timesExercice.length === 0).length,
};
