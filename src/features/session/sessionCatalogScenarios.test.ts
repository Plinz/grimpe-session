import { describe, expect, it } from 'vitest';

import { trainingCatalog } from '../../data/trainingCatalog';
import type { Level } from '../../types/training';
import { filterExercises, generateThemeSession, getAllowedLevels, getThemeDurationRange } from './sessionRules';

interface CatalogScenario {
  label: string;
  levelChoice: Level;
  subStructures: string[];
  detailCategory: string;
  targetMinutes: number;
}

const catalogScenarios: CatalogScenario[] = [
  {
    label: 'beginner boulder footwork',
    levelChoice: 'Débutant',
    subStructures: ['Bloc'],
    detailCategory: 'Techniques simples',
    targetMinutes: 30,
  },
  {
    label: 'intermediate hangboard fingers',
    levelChoice: 'Intermédiaire',
    subStructures: ['Poutre'],
    detailCategory: 'Force des doigts',
    targetMinutes: 30,
  },
  {
    label: 'advanced campus fingers',
    levelChoice: 'Avancé',
    subStructures: ['Pan Güllich'],
    detailCategory: 'Force des doigts',
    targetMinutes: 30,
  },
];

describe('real catalog session scenarios', () => {
  it.each(catalogScenarios)('generates at least one exercise for $label', (scenario) => {
    const levels = getAllowedLevels(scenario.levelChoice);
    const targetDuration = scenario.targetMinutes * 60;
    const availableExercises = filterExercises(trainingCatalog.exercises, {
      levels,
      subStructures: scenario.subStructures,
      detailCategory: scenario.detailCategory,
    });
    const firstAvailableExercise = availableExercises[0];

    expect(availableExercises.length).toBeGreaterThan(0);
    expect(firstAvailableExercise).toBeDefined();

    if (!firstAvailableExercise) {
      throw new Error(`No available exercise for ${scenario.label}`);
    }

    expect(getThemeDurationRange(availableExercises, firstAvailableExercise.subCategory)).not.toBeNull();

    const result = generateThemeSession({
      exercises: trainingCatalog.exercises,
      levels,
      subStructures: scenario.subStructures,
      detailCategory: scenario.detailCategory,
      targetDuration,
      random: () => 0,
    });

    expect(result.exercises.length).toBeGreaterThan(0);
    expect(result.actualDuration).toBeGreaterThan(0);
    expect(result.actualDuration).toBeLessThanOrEqual(targetDuration);
    expect(
      result.exercises.every(
        (sessionExercise) =>
          sessionExercise.exercise.detailCategory === scenario.detailCategory &&
          levels.includes(sessionExercise.exercise.level) &&
          sessionExercise.exercise.subStructures.some((subStructure) => scenario.subStructures.includes(subStructure)),
      ),
    ).toBe(true);
  });
});
