import { describe, expect, it } from 'vitest';

import { catalogStats, trainingCatalog } from './trainingCatalog';

describe('training catalog', () => {
  it('loads every exercise with at least one calculable duration', () => {
    expect(catalogStats.exercisesWithoutDuration).toBe(0);
    expect(catalogStats.rawExerciseCount).toBeGreaterThanOrEqual(catalogStats.exerciseCount);
    expect(trainingCatalog.exercises.every((exercise) => exercise.timesExercice.length > 0)).toBe(true);
    expect(trainingCatalog.exercises.every((exercise) => exercise.repetitionDuration !== null)).toBe(true);
  });
});
