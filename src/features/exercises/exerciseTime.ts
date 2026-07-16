import type { ExerciseTime, RawExercise, RawNumberRange } from '../../types/training';

function normalizeRange(value: RawNumberRange, fallback: number): { min: number; max: number } {
  if (value === null || value === undefined) {
    return { min: fallback, max: fallback };
  }

  if (typeof value === 'number') {
    return { min: value, max: value };
  }

  const min = typeof value.min === 'number' ? value.min : fallback;
  const max = typeof value.max === 'number' ? value.max : min;

  return min <= max ? { min, max } : { min: max, max: min };
}

function toPositiveInteger(value: number): number {
  return Math.max(0, Math.trunc(value));
}

export function computeExerciseTimes(raw: Pick<RawExercise, 'series' | 'restBtwSeries' | 'repetitions' | 'repetitionDuration' | 'restBtwRepetition'>): ExerciseTime[] {
  if (raw.repetitionDuration === null || raw.repetitionDuration === undefined) {
    return [];
  }

  const seriesRange = normalizeRange(raw.series, 1);
  const repetitionRange = normalizeRange(raw.repetitions, 1);
  const restBtwSeries = toPositiveInteger(raw.restBtwSeries ?? 0);
  const repetitionDuration = toPositiveInteger(raw.repetitionDuration);
  const restBtwRepetition = toPositiveInteger(raw.restBtwRepetition ?? 0);
  const timesByDuration = new Map<number, ExerciseTime>();

  for (let series = toPositiveInteger(seriesRange.min); series <= toPositiveInteger(seriesRange.max); series += 1) {
    for (let repetitions = toPositiveInteger(repetitionRange.min); repetitions <= toPositiveInteger(repetitionRange.max); repetitions += 1) {
      const duration =
        series * (repetitions * (repetitionDuration + restBtwRepetition) + restBtwSeries) -
        restBtwSeries -
        series * restBtwRepetition;

      if (duration > 0 && !timesByDuration.has(duration)) {
        timesByDuration.set(duration, {
          duration,
          series,
          repetitions,
          repetitionDuration,
          restBtwSeries,
          restBtwRepetition,
        });
      }
    }
  }

  return Array.from(timesByDuration.values()).sort((left, right) => left.duration - right.duration);
}
