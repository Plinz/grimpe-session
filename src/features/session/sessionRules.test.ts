import { describe, expect, it } from 'vitest';

import type { Exercise, ExerciseTime, Level } from '../../types/training';
import type { SessionExercise } from '../../types/session';
import {
  filterExercises,
  filterReplacementCandidates,
  generateThemeSession,
  getAlertsForSession,
  getAllowedLevels,
  getHelpText,
  getReplacementCandidates,
  getReplacementRelevanceLabel,
  getSessionDiagnostics,
  getThemeDurationRange,
  getWarmupsForSession,
  hydrateFavoriteSession,
  selectClosestExerciseTime,
  sortSessionExercises,
} from './sessionRules';

const baseTime: ExerciseTime = {
  duration: 600,
  series: 1,
  repetitions: 1,
  repetitionDuration: 600,
  restBtwSeries: 0,
  restBtwRepetition: 0,
};

function makeTime(duration: number): ExerciseTime {
  return { ...baseTime, duration, repetitionDuration: duration };
}

function makeExercise(overrides: Partial<Exercise> & Pick<Exercise, 'id' | 'name'>): Exercise {
  return {
    id: overrides.id,
    name: overrides.name,
    category: overrides.category ?? 'Physique',
    subCategory: overrides.subCategory ?? 'Force',
    detailCategory: overrides.detailCategory ?? 'Force de Tirage',
    group: overrides.group ?? null,
    exerciceTypes: overrides.exerciceTypes ?? [],
    structure: overrides.structure ?? 'Hors mur',
    subStructures: overrides.subStructures ?? ['Poutre'],
    level: overrides.level ?? 'Débutant',
    priority: overrides.priority ?? 1,
    series: overrides.series ?? null,
    restBtwSeries: overrides.restBtwSeries ?? null,
    repetitions: overrides.repetitions ?? null,
    repetitionDuration: overrides.repetitionDuration ?? null,
    restBtwRepetition: overrides.restBtwRepetition ?? null,
    description: overrides.description ?? null,
    variations: overrides.variations ?? null,
    regulations: overrides.regulations ?? null,
    timesExercice: overrides.timesExercice ?? [baseTime],
    source: overrides.source ?? ({} as Exercise['source']),
  };
}

describe('session rules', () => {
  it('expands selected level with lower compatible levels', () => {
    expect(getAllowedLevels('Débutant')).toEqual(['Débutant']);
    expect(getAllowedLevels('Intermédiaire')).toEqual(['Intermédiaire', 'Débutant']);
    expect(getAllowedLevels('Avancé')).toEqual(['Avancé', 'Intermédiaire', 'Débutant']);
  });

  it('filters exercises by level, substructure and calculable duration', () => {
    const exercises = [
      makeExercise({ id: 'a', name: 'Compatible', level: 'Débutant', subStructures: ['Bloc'] }),
      makeExercise({ id: 'b', name: 'Wrong support', level: 'Débutant', subStructures: ['Voie'] }),
      makeExercise({ id: 'c', name: 'Wrong level', level: 'Avancé', subStructures: ['Bloc'] }),
      makeExercise({ id: 'd', name: 'No duration', level: 'Débutant', subStructures: ['Bloc'], timesExercice: [] }),
    ];

    expect(filterExercises(exercises, { levels: ['Débutant'], subStructures: ['Bloc'] }).map((exercise) => exercise.id)).toEqual(['a']);
  });

  it('computes duration range with 10 minute step and force power cap', () => {
    const range = getThemeDurationRange(
      [
        makeExercise({ id: 'a', name: 'Short', subCategory: 'Puissance', timesExercice: [makeTime(90), makeTime(4_000)] }),
        makeExercise({ id: 'b', name: 'Long', subCategory: 'Puissance', timesExercice: [makeTime(600), makeTime(8_000)] }),
      ],
      'Puissance',
    );

    expect(range).toEqual({ minMinutes: 10, maxMinutes: 90, stepMinutes: 10 });
  });

  it('generates a theme by priority, then level, then fills remaining duration', () => {
    const exercises = [
      makeExercise({ id: 'beginner', name: 'Beginner', level: 'Débutant', priority: 1, timesExercice: [makeTime(600)] }),
      makeExercise({ id: 'advanced', name: 'Advanced', level: 'Avancé', priority: 2, timesExercice: [makeTime(600)] }),
      makeExercise({ id: 'lower-priority', name: 'Lower priority', level: 'Avancé', priority: 2, timesExercice: [makeTime(600)] }),
    ];

    const result = generateThemeSession({
      exercises,
      levels: ['Avancé', 'Intermédiaire', 'Débutant'],
      subStructures: ['Poutre'],
      detailCategory: 'Force de Tirage',
      targetDuration: 1_200,
      random: () => 0,
    });

    expect(result.actualDuration).toBe(1_200);
    expect(result.warning).toBeNull();
    expect(result.exercises.map((sessionExercise) => sessionExercise.exercise.id)).toEqual(['beginner', 'advanced']);
  });

  it('covers multiple selected objectives when possible and avoids duplicate exercise names', () => {
    const exercises = [
      makeExercise({ id: 'pull-shared', name: 'Shared drill', detailCategory: 'Force de Tirage', priority: 1, timesExercice: [makeTime(600)] }),
      makeExercise({ id: 'push-shared', name: 'Shared drill', detailCategory: 'Force de Poussée', priority: 1, timesExercice: [makeTime(600)] }),
      makeExercise({ id: 'push-specific', name: 'Push specific', detailCategory: 'Force de Poussée', priority: 2, timesExercice: [makeTime(600)] }),
    ];

    const result = generateThemeSession({
      exercises,
      levels: ['Débutant'],
      subStructures: ['Poutre'],
      detailCategories: ['Force de Tirage', 'Force de Poussée'],
      targetDuration: 1_200,
    });

    expect(result.warning).toBeNull();
    expect(result.exercises.map((sessionExercise) => sessionExercise.themeDetailCategory).sort()).toEqual([
      'Force de Poussée',
      'Force de Tirage',
    ]);
    expect(new Set(result.exercises.map((sessionExercise) => sessionExercise.exercise.name)).size).toBe(result.exercises.length);
  });

  it('excludes exercises from already selected groups during generation', () => {
    const exercises = [
      makeExercise({ id: 'advanced-a', name: 'Advanced A', level: 'Avancé', group: 'traction', timesExercice: [makeTime(600)] }),
      makeExercise({ id: 'advanced-b', name: 'Advanced B', level: 'Avancé', group: 'traction', timesExercice: [makeTime(600)] }),
      makeExercise({ id: 'advanced-c', name: 'Advanced C', level: 'Avancé', group: 'blocage', timesExercice: [makeTime(600)] }),
    ];

    const result = generateThemeSession({
      exercises,
      levels: ['Avancé', 'Intermédiaire', 'Débutant'],
      subStructures: ['Poutre'],
      detailCategory: 'Force de Tirage',
      targetDuration: 1_200,
      random: () => 0,
    });

    expect(result.exercises.map((sessionExercise) => sessionExercise.exercise.group)).toEqual(['traction', 'blocage']);
  });

  it('selects matching alerts and warmups once per session', () => {
    const sessionExercises: SessionExercise[] = [
      {
        exercise: makeExercise({
          id: 'a',
          name: 'Alerted',
          subCategory: 'Force',
          exerciceTypes: ['Petites Prises'],
          subStructures: ['Poutre', 'Bloc'],
        }),
        selectedTime: baseTime,
        themeDetailCategory: 'Force de Tirage',
      },
    ];

    expect(getAlertsForSession(sessionExercises, { Force: 'Force alert', PetitesPrises: 'Small holds alert' })).toEqual([
      { key: 'Force', text: 'Force alert' },
      { key: 'PetitesPrises', text: 'Small holds alert' },
    ]);
    expect(
      getWarmupsForSession(sessionExercises, {
        cardio: 'cardio',
        mobility: 'mobility',
        hangboard: 'hangboard',
        boulder: 'boulder',
        ground: 'ground',
      }).map((warmup) => warmup.key),
    ).toEqual(['cardio', 'mobility', 'hangboard', 'boulder']);
  });

  it('sorts replacement candidates by relevance and removes current session exercises', () => {
    const replacedExercise = makeExercise({ id: 'replaced', name: 'Replaced' });
    const alreadySelected = makeExercise({ id: 'selected', name: 'Already selected' });
    const exercises = [
      replacedExercise,
      alreadySelected,
      makeExercise({ id: 'same-name-as-selected', name: 'Already selected', detailCategory: 'Force de Tirage' }),
      makeExercise({ id: 'same-detail', name: 'Same detail', detailCategory: 'Force de Tirage' }),
      makeExercise({ id: 'same-sub', name: 'Same sub', detailCategory: 'Force de Poussée' }),
      makeExercise({ id: 'same-category', name: 'Same category', subCategory: 'Gainage', detailCategory: 'Gainage ventral' }),
      makeExercise({ id: 'compatible', name: 'Compatible', category: 'Technique', subCategory: 'Pose de pieds', detailCategory: 'Precision' }),
    ];
    const sessionExercises: SessionExercise[] = [
      { exercise: replacedExercise, selectedTime: baseTime, themeDetailCategory: replacedExercise.detailCategory },
      { exercise: alreadySelected, selectedTime: baseTime, themeDetailCategory: alreadySelected.detailCategory },
    ];

    const candidates = getReplacementCandidates({
      exercises,
      replacedSessionExercise: sessionExercises[0],
      sessionExercises,
      levels: ['Débutant'],
      subStructures: ['Poutre'],
    });

    expect(candidates.map((candidate) => candidate.exercise.id)).toEqual([
      'same-detail',
      'same-sub',
      'same-category',
      'compatible',
    ]);
    expect(candidates.map((candidate) => candidate.relevance)).toEqual(['detailCategory', 'subCategory', 'category', 'compatible']);
  });

  it('sorts replacement candidates by highest level before priority within the same relevance', () => {
    const replacedExercise = makeExercise({ id: 'replaced', name: 'Replaced' });
    const exercises = [
      replacedExercise,
      makeExercise({ id: 'beginner-best-priority', name: 'Beginner best priority', level: 'Débutant', priority: 1 }),
      makeExercise({ id: 'advanced-lower-priority', name: 'Advanced lower priority', level: 'Avancé', priority: 9 }),
    ];
    const sessionExercises: SessionExercise[] = [
      { exercise: replacedExercise, selectedTime: baseTime, themeDetailCategory: replacedExercise.detailCategory },
    ];

    const candidates = getReplacementCandidates({
      exercises,
      replacedSessionExercise: sessionExercises[0],
      sessionExercises,
      levels: ['Avancé', 'Intermédiaire', 'Débutant'],
      subStructures: ['Poutre'],
    });

    expect(candidates.map((candidate) => candidate.exercise.id)).toEqual([
      'advanced-lower-priority',
      'beginner-best-priority',
    ]);
  });

  it('selects the closest replacement duration and keeps the shorter one on ties', () => {
    const exercise = makeExercise({ id: 'a', name: 'Variable', timesExercice: [makeTime(600), makeTime(900), makeTime(1_200)] });

    expect(selectClosestExerciseTime(exercise, 760)?.duration).toBe(900);
    expect(selectClosestExerciseTime(exercise, 750)?.duration).toBe(600);
  });

  it('filters replacement candidates by query and relevance', () => {
    const candidates = [
      {
        exercise: makeExercise({
          id: 'detail',
          name: 'Travail de pointe',
          category: 'Technique',
          subCategory: 'Travail des pieds',
          detailCategory: 'Techniques simples',
          subStructures: ['Bloc'],
        }),
        relevance: 'detailCategory' as const,
        relevanceLabel: 'Même objectif : Techniques simples',
      },
      {
        exercise: makeExercise({
          id: 'compatible',
          name: 'Suspension lestee',
          category: 'Physique',
          subCategory: 'Force',
          detailCategory: 'Force des doigts',
          subStructures: ['Poutre'],
          exerciceTypes: ['Lest'],
        }),
        relevance: 'compatible' as const,
        relevanceLabel: 'Compatible avec niveau et structures enregistrés',
      },
      {
        exercise: makeExercise({
          id: 'same-sub',
          name: 'Pose de pointe avancee',
          category: 'Technique',
          subCategory: 'Travail des pieds',
          detailCategory: 'Techniques avancees',
          subStructures: ['Voie'],
        }),
        relevance: 'subCategory' as const,
        relevanceLabel: 'Même famille : Travail des pieds',
      },
      {
        exercise: makeExercise({
          id: 'same-category',
          name: 'Lecture rapide',
          category: 'Technique',
          subCategory: 'Lecture',
          detailCategory: 'Lecture de voie',
          subStructures: ['Bloc'],
        }),
        relevance: 'category' as const,
        relevanceLabel: 'Même thème : Technique',
      },
    ];

    expect(filterReplacementCandidates(candidates, { query: 'pointe', relevance: 'all' }).map((candidate) => candidate.exercise.id)).toEqual([
      'detail',
      'same-sub',
    ]);
    expect(filterReplacementCandidates(candidates, { relevance: 'subCategory' }).map((candidate) => candidate.exercise.id)).toEqual([
      'detail',
      'same-sub',
    ]);
    expect(filterReplacementCandidates(candidates, { relevance: 'category' }).map((candidate) => candidate.exercise.id)).toEqual([
      'detail',
      'same-sub',
      'same-category',
    ]);
    expect(filterReplacementCandidates(candidates, { query: 'lest', relevance: 'compatible' }).map((candidate) => candidate.exercise.id)).toEqual([
      'compatible',
    ]);
    expect(filterReplacementCandidates(candidates, { query: 'bloc', relevance: 'compatible' })).toEqual([]);
    expect(getReplacementRelevanceLabel('all')).toBe('Tous');
    expect(getReplacementRelevanceLabel('detailCategory')).toBe('Même objectif');
    expect(getReplacementRelevanceLabel('compatible')).toBe('Compatible avec niveau et structures enregistrés');
  });

  it('finds help text with normalized catalog keys', () => {
    expect(getHelpText({ 'Force de Tirage': 'Aide force' }, 'Force de tirage')).toBe('Aide force');
    expect(getHelpText({ Pan: 'Aide pan' }, 'pan')).toBe('Aide pan');
    expect(getHelpText({ Pan: 'Aide pan' }, 'Voie')).toBeNull();
  });

  it('hydrates a favorite session from the current catalog and reports missing exercises', () => {
    const exercise = makeExercise({
      id: 'a',
      name: 'Catalog exercise',
      level: 'Intermédiaire',
      subStructures: ['Bloc'],
      timesExercice: [makeTime(600), makeTime(900)],
    });
    const favoriteSession = {
      id: 'session-a',
      createdAt: '2026-06-26T10:00:00.000Z',
      name: 'Saved session',
      totalDuration: 900,
      exercises: [
        {
          exerciseId: 'a',
          exerciseName: 'Catalog exercise',
          category: exercise.category,
          subCategory: exercise.subCategory,
          detailCategory: exercise.detailCategory,
          level: exercise.level,
          subStructures: exercise.subStructures,
          selectedTime: makeTime(800),
        },
        {
          exerciseId: 'missing',
          exerciseName: 'Missing exercise',
          category: 'Technique',
          subCategory: 'Gestuelle',
          detailCategory: 'Precision',
          level: 'Débutant' as Level,
          subStructures: ['Voie'],
          selectedTime: makeTime(600),
        },
      ],
    };

    const result = hydrateFavoriteSession(favoriteSession, [exercise]);

    expect(result.exercises).toHaveLength(1);
    expect(result.exercises[0].selectedTime.duration).toBe(900);
    expect(result.levels).toEqual(['Intermédiaire', 'Débutant']);
    expect(result.subStructures).toEqual(['Bloc']);
    expect(result.missingExerciseNames).toEqual(['Missing exercise']);
  });

  it('summarizes session diagnostics and safety limits', () => {
    const forceExercise = makeExercise({
      id: 'force',
      name: 'Force',
      category: 'Physique',
      subCategory: 'Force',
      detailCategory: 'Force des doigts',
      level: 'Avancé',
      subStructures: ['Poutre'],
      timesExercice: [makeTime(5_500)],
    });
    const technicalExercise = makeExercise({
      id: 'technical',
      name: 'Technical',
      category: 'Technique',
      subCategory: 'Travail des pieds',
      detailCategory: 'Techniques simples',
      level: 'Débutant',
      subStructures: ['Bloc'],
      timesExercice: [makeTime(600)],
    });

    const diagnostics = getSessionDiagnostics([
      { exercise: forceExercise, selectedTime: forceExercise.timesExercice[0], themeDetailCategory: forceExercise.detailCategory },
      { exercise: technicalExercise, selectedTime: technicalExercise.timesExercice[0], themeDetailCategory: technicalExercise.detailCategory },
    ]);

    expect(diagnostics.totalDuration).toBe(6_100);
    expect(diagnostics.forcePowerDuration).toBe(5_500);
    expect(diagnostics.isForcePowerOverRecommendedLimit).toBe(true);
    expect(diagnostics.isSessionOverHardLimit).toBe(false);
    expect(diagnostics.categories).toEqual(['Physique', 'Technique']);
    expect(diagnostics.detailCategories).toEqual(['Force des doigts', 'Techniques simples']);
    expect(diagnostics.subStructures).toEqual(['Bloc', 'Poutre']);
    expect(diagnostics.highestLevel).toBe('Avancé');
  });

  it('can sort mobility at the beginning or end of the session', () => {
    const mobilityExercise = makeExercise({
      id: 'mobility',
      name: 'Mobility',
      subCategory: 'Souplesse et mobilité',
      detailCategory: 'Mobilite active',
    });
    const mentalExercise = makeExercise({ id: 'mental', name: 'Mental', category: 'Mental', subCategory: 'Visualisation' });
    const sessionExercises: SessionExercise[] = [
      { exercise: mobilityExercise, selectedTime: baseTime, themeDetailCategory: mobilityExercise.detailCategory },
      { exercise: mentalExercise, selectedTime: baseTime, themeDetailCategory: mentalExercise.detailCategory },
    ];

    expect(sortSessionExercises(sessionExercises, 'start').map((sessionExercise) => sessionExercise.exercise.id)).toEqual([
      'mobility',
      'mental',
    ]);
    expect(sortSessionExercises(sessionExercises, 'end').map((sessionExercise) => sessionExercise.exercise.id)).toEqual([
      'mental',
      'mobility',
    ]);
  });
});
