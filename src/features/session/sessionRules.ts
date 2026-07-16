import { normalizeComparableValue } from '../exercises/normalization';
import type { AlertCatalog, Exercise, ExerciseTime, HelpCatalog, Level, WarmupCatalog } from '../../types/training';
import type {
  DurationRange,
  FavoriteSession,
  MobilityPosition,
  SessionDiagnostics,
  SessionExercise,
  SessionGenerationResult,
} from '../../types/session';

export const LEVEL_CHOICES: Level[] = ['Débutant', 'Intermédiaire', 'Avancé'];

const LEVEL_RANK: Record<Level, number> = {
  Débutant: 1,
  Intermédiaire: 2,
  Avancé: 3,
};

const SORT_ORDER = new Map<string, number>([
  ['category:Mental', 10],
  ['category:Technique', 20],
  ['subCategory:Puissance', 30],
  ['subCategory:Force', 40],
  ['subCategory:Gainage', 50],
  ['subCategory:Endurance', 60],
  ['subCategory:Antagonistes', 70],
]);

const MOBILITY_SUBCATEGORY = 'Souplesse et mobilité';
const TIME_STEP_MINUTES = 10;
const DEFAULT_MAX_THEME_MINUTES = 120;
const MAX_FORCE_POWER_MINUTES = 90;
const MAX_SESSION_SECONDS = 14_400;
const FORCE_POWER_SUBCATEGORIES = new Set(['Force', 'Puissance']);

export function getAllowedLevels(levelChoice: Level): Level[] {
  if (levelChoice === 'Avancé') {
    return ['Avancé', 'Intermédiaire', 'Débutant'];
  }

  if (levelChoice === 'Intermédiaire') {
    return ['Intermédiaire', 'Débutant'];
  }

  return ['Débutant'];
}

export function getExerciseMinTime(exercise: Exercise): ExerciseTime | undefined {
  return exercise.timesExercice[0];
}

export function getExerciseMaxTime(exercise: Exercise): ExerciseTime | undefined {
  return exercise.timesExercice[exercise.timesExercice.length - 1];
}

export function getSessionDuration(exercises: SessionExercise[]): number {
  return exercises.reduce((total, sessionExercise) => total + sessionExercise.selectedTime.duration, 0);
}

function getHighestLevel(levels: Level[]): Level | null {
  return levels.reduce<Level | null>((highestLevel, currentLevel) => {
    if (!highestLevel || LEVEL_RANK[currentLevel] > LEVEL_RANK[highestLevel]) {
      return currentLevel;
    }

    return highestLevel;
  }, null);
}

export function getSessionDiagnostics(sessionExercises: SessionExercise[]): SessionDiagnostics {
  const forcePowerDuration = sessionExercises
    .filter((sessionExercise) => ['Force', 'Puissance'].includes(sessionExercise.exercise.subCategory))
    .reduce((total, sessionExercise) => total + sessionExercise.selectedTime.duration, 0);

  return {
    totalDuration: getSessionDuration(sessionExercises),
    forcePowerDuration,
    isForcePowerOverRecommendedLimit: forcePowerDuration > MAX_FORCE_POWER_MINUTES * 60,
    isSessionOverHardLimit: isSessionTooLong(sessionExercises),
    categories: getUniqueOptions(sessionExercises.map((sessionExercise) => sessionExercise.exercise.category)),
    detailCategories: getUniqueOptions(sessionExercises.map((sessionExercise) => sessionExercise.exercise.detailCategory)),
    subStructures: getUniqueOptions(sessionExercises.flatMap((sessionExercise) => sessionExercise.exercise.subStructures)),
    highestLevel: getHighestLevel(sessionExercises.map((sessionExercise) => sessionExercise.exercise.level)),
  };
}

export function isWithinTolerance(actual: number, target: number): boolean {
  return Math.abs(target - actual) <= target * 0.05;
}

export function getUniqueOptions(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((left, right) => left.localeCompare(right, 'fr'));
}

export interface ExerciseFilter {
  levels?: Level[];
  structures?: string[];
  subStructures?: string[];
  category?: string | null;
  subCategory?: string | null;
  detailCategory?: string | null;
  detailCategories?: string[];
  excludedDetailCategories?: string[];
  maxMinDuration?: number;
  excludedExerciseIds?: string[];
  excludedGroups?: string[];
  excludedExerciseNames?: string[];
}

export function filterExercises(exercises: Exercise[], filter: ExerciseFilter): Exercise[] {
  const excludedDetailCategories = new Set(filter.excludedDetailCategories ?? []);
  const excludedExerciseIds = new Set(filter.excludedExerciseIds ?? []);
  const excludedGroups = new Set(filter.excludedGroups ?? []);
  const excludedExerciseNames = new Set((filter.excludedExerciseNames ?? []).map(normalizeComparableValue));
  const detailCategories = new Set(filter.detailCategories ?? []);

  return exercises.filter((exercise) => {
    const minTime = getExerciseMinTime(exercise);

    if (!minTime) {
      return false;
    }

    if (filter.levels && !filter.levels.includes(exercise.level)) {
      return false;
    }

    if (filter.structures?.length && !filter.structures.includes(exercise.structure)) {
      return false;
    }

    if (filter.subStructures?.length && !exercise.subStructures.some((subStructure) => filter.subStructures?.includes(subStructure))) {
      return false;
    }

    if (filter.category && exercise.category !== filter.category) {
      return false;
    }

    if (filter.subCategory && exercise.subCategory !== filter.subCategory) {
      return false;
    }

    if (filter.detailCategory && exercise.detailCategory !== filter.detailCategory) {
      return false;
    }

    if (detailCategories.size > 0 && !detailCategories.has(exercise.detailCategory)) {
      return false;
    }

    if (excludedDetailCategories.has(exercise.detailCategory)) {
      return false;
    }

    if (excludedExerciseIds.has(exercise.id)) {
      return false;
    }

    if (exercise.group && excludedGroups.has(exercise.group)) {
      return false;
    }

    if (excludedExerciseNames.has(normalizeComparableValue(exercise.name))) {
      return false;
    }

    if (filter.maxMinDuration !== undefined && minTime.duration > filter.maxMinDuration) {
      return false;
    }

    return true;
  });
}

export function getStructureOptions(exercises: Exercise[], levels: Level[]): string[] {
  return getUniqueOptions(filterExercises(exercises, { levels }).map((exercise) => exercise.structure));
}

export function getSubStructureOptions(exercises: Exercise[], levels: Level[], structures: string[]): string[] {
  return getUniqueOptions(filterExercises(exercises, { levels, structures }).flatMap((exercise) => exercise.subStructures));
}

export function getCategoryOptions(
  exercises: Exercise[],
  levels: Level[],
  subStructures: string[],
  excludedDetailCategories: string[],
): string[] {
  return getUniqueOptions(
    filterExercises(exercises, { levels, subStructures, excludedDetailCategories }).map((exercise) => exercise.category),
  );
}

export function getSubCategoryOptions(
  exercises: Exercise[],
  levels: Level[],
  subStructures: string[],
  category: string,
  excludedDetailCategories: string[],
): string[] {
  return getUniqueOptions(
    filterExercises(exercises, { levels, subStructures, category, excludedDetailCategories }).map((exercise) => exercise.subCategory),
  );
}

export function getDetailCategoryOptions(
  exercises: Exercise[],
  levels: Level[],
  subStructures: string[],
  category: string,
  subCategory: string,
  excludedDetailCategories: string[],
): string[] {
  return getUniqueOptions(
    filterExercises(exercises, { levels, subStructures, category, subCategory, excludedDetailCategories }).map(
      (exercise) => exercise.detailCategory,
    ),
  );
}

function roundUpToStepMinutes(durationSeconds: number): number {
  return Math.max(TIME_STEP_MINUTES, Math.ceil(durationSeconds / 60 / TIME_STEP_MINUTES) * TIME_STEP_MINUTES);
}

function roundDownToStepMinutes(durationSeconds: number): number {
  return Math.floor(durationSeconds / 60 / TIME_STEP_MINUTES) * TIME_STEP_MINUTES;
}

export function getThemeDurationRange(availableExercises: Exercise[], subCategory: string): DurationRange | null {
  const minDurations = availableExercises.map(getExerciseMinTime).filter((time): time is ExerciseTime => Boolean(time));
  const maxDurations = availableExercises.map(getExerciseMaxTime).filter((time): time is ExerciseTime => Boolean(time));

  if (minDurations.length === 0 || maxDurations.length === 0) {
    return null;
  }

  const minDuration = Math.min(...minDurations.map((time) => time.duration));
  const sumMaxDuration = maxDurations.reduce((total, time) => total + time.duration, 0);
  const maxThemeMinutes = FORCE_POWER_SUBCATEGORIES.has(subCategory) ? MAX_FORCE_POWER_MINUTES : DEFAULT_MAX_THEME_MINUTES;
  const minMinutes = roundUpToStepMinutes(minDuration);
  const maxMinutes = Math.max(
    minMinutes,
    Math.min(DEFAULT_MAX_THEME_MINUTES, maxThemeMinutes, roundDownToStepMinutes(sumMaxDuration)),
  );

  return {
    minMinutes,
    maxMinutes,
    stepMinutes: TIME_STEP_MINUTES,
  };
}

function getBestExercises(candidates: Exercise[]): Exercise[] {
  const bestPriority = Math.min(...candidates.map((exercise) => exercise.priority));
  const priorityMatches = candidates.filter((exercise) => exercise.priority === bestPriority);
  const bestLevelRank = Math.max(...priorityMatches.map((exercise) => LEVEL_RANK[exercise.level]));

  return priorityMatches.filter((exercise) => LEVEL_RANK[exercise.level] === bestLevelRank);
}

export function chooseBestExercise(candidates: Exercise[], random: () => number = Math.random): Exercise | null {
  if (candidates.length === 0) {
    return null;
  }

  const bestExercises = getBestExercises(candidates);
  const randomIndex = Math.min(bestExercises.length - 1, Math.floor(random() * bestExercises.length));
  return bestExercises[randomIndex] ?? null;
}

export interface GenerateThemeInput {
  exercises: Exercise[];
  levels: Level[];
  subStructures: string[];
  category?: string;
  subCategory?: string;
  detailCategory?: string;
  detailCategories?: string[];
  targetDuration: number;
  excludedExerciseIds?: string[];
  excludedGroups?: string[];
  excludedExerciseNames?: string[];
  random?: () => number;
}

function getExerciseNameKey(exercise: Exercise): string {
  return normalizeComparableValue(exercise.name);
}

function getSortedCandidateExercises(candidates: Exercise[]): Exercise[] {
  return [...candidates].sort((left, right) => {
    const leftMinTime = getExerciseMinTime(left)?.duration ?? Number.POSITIVE_INFINITY;
    const rightMinTime = getExerciseMinTime(right)?.duration ?? Number.POSITIVE_INFINITY;
    const priorityDiff = left.priority - right.priority;
    const levelDiff = LEVEL_RANK[right.level] - LEVEL_RANK[left.level];

    return priorityDiff || levelDiff || leftMinTime - rightMinTime || left.name.localeCompare(right.name, 'fr');
  });
}

function canAddExercise(exercise: Exercise, excludedGroups: Set<string>, excludedExerciseNames: Set<string>): boolean {
  if (exercise.group && excludedGroups.has(exercise.group)) {
    return false;
  }

  return !excludedExerciseNames.has(getExerciseNameKey(exercise));
}

function addExerciseToGuards(exercise: Exercise, excludedGroups: Set<string>, excludedExerciseNames: Set<string>) {
  if (exercise.group) {
    excludedGroups.add(exercise.group);
  }

  excludedExerciseNames.add(getExerciseNameKey(exercise));
}

function getNextExerciseTime(exercise: Exercise, currentTime: ExerciseTime): ExerciseTime | null {
  return exercise.timesExercice.find((time) => time.duration > currentTime.duration) ?? null;
}

function increaseSelectionWithinTarget(selection: SessionExercise[], targetDuration: number): SessionExercise[] {
  let nextSelection = selection;
  let currentDuration = getSessionDuration(nextSelection);
  let didIncrease = true;

  while (didIncrease) {
    didIncrease = false;
    const exerciseOrder = [...nextSelection]
      .map((sessionExercise, index) => ({ sessionExercise, index }))
      .sort((left, right) => {
        const priorityDiff = left.sessionExercise.exercise.priority - right.sessionExercise.exercise.priority;
        const levelDiff = LEVEL_RANK[right.sessionExercise.exercise.level] - LEVEL_RANK[left.sessionExercise.exercise.level];

        return priorityDiff || levelDiff || left.index - right.index;
      });

    for (const { sessionExercise, index } of exerciseOrder) {
      const nextTime = getNextExerciseTime(sessionExercise.exercise, sessionExercise.selectedTime);
      const durationDelta = nextTime ? nextTime.duration - sessionExercise.selectedTime.duration : 0;

      if (!nextTime || currentDuration + durationDelta > targetDuration) {
        continue;
      }

      nextSelection = nextSelection.map((currentSessionExercise, currentIndex) =>
        currentIndex === index ? { ...currentSessionExercise, selectedTime: nextTime } : currentSessionExercise,
      );
      currentDuration += durationDelta;
      didIncrease = true;
    }
  }

  return nextSelection;
}

function getObjectiveCandidates(input: GenerateThemeInput, detailCategories: string[], excludedExerciseIds: Set<string>): Map<string, Exercise[]> {
  return new Map(
    detailCategories.map((detailCategory) => [
      detailCategory,
      getSortedCandidateExercises(
        filterExercises(input.exercises, {
          levels: input.levels,
          subStructures: input.subStructures,
          category: input.category,
          subCategory: input.subCategory,
          detailCategory,
          excludedExerciseIds: Array.from(excludedExerciseIds),
          excludedGroups: input.excludedGroups,
          excludedExerciseNames: input.excludedExerciseNames,
        }),
      ),
    ]),
  );
}

function getCoverageSelection(
  detailCategories: string[],
  candidatesByObjective: Map<string, Exercise[]>,
  targetDuration: number,
  excludedGroups: Set<string>,
  excludedExerciseNames: Set<string>,
): SessionExercise[] {
  const orderedObjectives = [...detailCategories].sort((left, right) => {
    const countDiff = (candidatesByObjective.get(left)?.length ?? 0) - (candidatesByObjective.get(right)?.length ?? 0);
    return countDiff || detailCategories.indexOf(left) - detailCategories.indexOf(right);
  });
  let bestSelection: SessionExercise[] = [];
  let bestPriorityTotal = Number.POSITIVE_INFINITY;
  let bestDuration = 0;
  let visitedNodes = 0;
  const maxVisitedNodes = 25_000;

  const visit = (
    objectiveIndex: number,
    selection: SessionExercise[],
    duration: number,
    groups: Set<string>,
    names: Set<string>,
    priorityTotal: number,
  ) => {
    visitedNodes += 1;

    if (visitedNodes > maxVisitedNodes) {
      return;
    }

    const remainingObjectives = orderedObjectives.length - objectiveIndex;
    if (selection.length + remainingObjectives < bestSelection.length) {
      return;
    }

    if (objectiveIndex >= orderedObjectives.length) {
      const isBetter =
        selection.length > bestSelection.length ||
        (selection.length === bestSelection.length && priorityTotal < bestPriorityTotal) ||
        (selection.length === bestSelection.length && priorityTotal === bestPriorityTotal && duration > bestDuration);

      if (isBetter) {
        bestSelection = selection;
        bestPriorityTotal = priorityTotal;
        bestDuration = duration;
      }

      return;
    }

    const detailCategory = orderedObjectives[objectiveIndex];
    const candidates = (candidatesByObjective.get(detailCategory) ?? []).slice(0, 12);
    let triedCandidate = false;

    for (const candidate of candidates) {
      const candidateTime = getExerciseMinTime(candidate);

      if (!candidateTime || duration + candidateTime.duration > targetDuration || !canAddExercise(candidate, groups, names)) {
        continue;
      }

      triedCandidate = true;
      const nextGroups = new Set(groups);
      const nextNames = new Set(names);
      addExerciseToGuards(candidate, nextGroups, nextNames);
      visit(
        objectiveIndex + 1,
        [...selection, { exercise: candidate, selectedTime: candidateTime, themeDetailCategory: detailCategory }],
        duration + candidateTime.duration,
        nextGroups,
        nextNames,
        priorityTotal + candidate.priority,
      );
    }

    if (!triedCandidate || selection.length + remainingObjectives - 1 >= bestSelection.length) {
      visit(objectiveIndex + 1, selection, duration, groups, names, priorityTotal);
    }
  };

  visit(0, [], 0, excludedGroups, excludedExerciseNames, 0);

  return bestSelection;
}

export function generateThemeSession(input: GenerateThemeInput): SessionGenerationResult {
  const detailCategories = getUniqueOptions(input.detailCategories?.length ? input.detailCategories : input.detailCategory ? [input.detailCategory] : []);
  const excludedExerciseIds = new Set(input.excludedExerciseIds ?? []);
  const excludedGroups = new Set(input.excludedGroups ?? []);
  const excludedExerciseNames = new Set((input.excludedExerciseNames ?? []).map(normalizeComparableValue));
  let warning: string | null = null;

  if (detailCategories.length === 0) {
    return {
      exercises: [],
      targetDuration: input.targetDuration,
      actualDuration: 0,
      warning: 'Aucun objectif sélectionné pour générer le thème.',
    };
  }

  const candidatesByObjective = getObjectiveCandidates(input, detailCategories, excludedExerciseIds);
  let selectedExercises = getCoverageSelection(
    detailCategories,
    candidatesByObjective,
    input.targetDuration,
    excludedGroups,
    excludedExerciseNames,
  );

  for (const sessionExercise of selectedExercises) {
    excludedExerciseIds.add(sessionExercise.exercise.id);
    addExerciseToGuards(sessionExercise.exercise, excludedGroups, excludedExerciseNames);
  }

  const coveredObjectives = new Set(selectedExercises.map((sessionExercise) => sessionExercise.themeDetailCategory));

  if (coveredObjectives.size < detailCategories.length) {
    const missingObjectives = detailCategories.filter((detailCategory) => !coveredObjectives.has(detailCategory));
    warning = `Objectif(s) non couvert(s) faute de temps ou d'exercice compatible : ${missingObjectives.join(', ')}.`;
  }

  for (let guard = 0; guard < 300; guard += 1) {
    const currentDuration = getSessionDuration(selectedExercises);
    const remainingDuration = input.targetDuration - currentDuration;

    if (remainingDuration <= 0) {
      break;
    }

    const countsByObjective = detailCategories.reduce<Record<string, number>>((counts, detailCategory) => ({
      ...counts,
      [detailCategory]: selectedExercises.filter((sessionExercise) => sessionExercise.themeDetailCategory === detailCategory).length,
    }), {});
    const compatibleExercises = filterExercises(input.exercises, {
      levels: input.levels,
      subStructures: input.subStructures,
      category: input.category,
      subCategory: input.subCategory,
      detailCategories,
      maxMinDuration: remainingDuration,
      excludedExerciseIds: Array.from(excludedExerciseIds),
      excludedGroups: Array.from(excludedGroups),
      excludedExerciseNames: Array.from(excludedExerciseNames),
    }).sort((left, right) => {
      const countDiff = (countsByObjective[left.detailCategory] ?? 0) - (countsByObjective[right.detailCategory] ?? 0);
      const priorityDiff = left.priority - right.priority;
      const levelDiff = LEVEL_RANK[right.level] - LEVEL_RANK[left.level];
      const leftMinTime = getExerciseMinTime(left)?.duration ?? Number.POSITIVE_INFINITY;
      const rightMinTime = getExerciseMinTime(right)?.duration ?? Number.POSITIVE_INFINITY;

      return countDiff || priorityDiff || levelDiff || leftMinTime - rightMinTime || left.name.localeCompare(right.name, 'fr');
    });

    const nextExercise = compatibleExercises[0];
    const nextTime = nextExercise ? getExerciseMinTime(nextExercise) : undefined;

    if (!nextExercise || !nextTime) {
      break;
    }

    selectedExercises = [
      ...selectedExercises,
      {
        exercise: nextExercise,
        selectedTime: nextTime,
        themeDetailCategory: nextExercise.detailCategory,
      },
    ];
    excludedExerciseIds.add(nextExercise.id);
    addExerciseToGuards(nextExercise, excludedGroups, excludedExerciseNames);
  }

  selectedExercises = increaseSelectionWithinTarget(selectedExercises, input.targetDuration);
  const actualDuration = getSessionDuration(selectedExercises);

  if (selectedExercises.length === 0) {
    warning = warning ?? 'Aucun exercice compatible n\'a pu être ajouté dans le temps disponible.';
  } else if (!isWithinTolerance(actualDuration, input.targetDuration)) {
    const minutes = Math.round(actualDuration / 60);
    warning = warning ?? `Thème incomplet : ${minutes} min générées, faute d'exercice compatible dans le temps restant.`;
  }

  return {
    exercises: selectedExercises,
    targetDuration: input.targetDuration,
    actualDuration,
    warning,
  };
}

export type ReplacementRelevance = 'detailCategory' | 'subCategory' | 'category' | 'compatible';
export type ReplacementRelevanceFilter = ReplacementRelevance | 'all';

export interface ReplacementCandidate {
  exercise: Exercise;
  relevance: ReplacementRelevance;
  relevanceLabel: string;
}

export interface ReplacementCandidateFilter {
  query?: string;
  relevance?: ReplacementRelevanceFilter;
}

const REPLACEMENT_WEIGHT: Record<ReplacementRelevance, number> = {
  detailCategory: 10,
  subCategory: 20,
  category: 30,
  compatible: 40,
};

const REPLACEMENT_FILTER_RELEVANCE: Record<ReplacementRelevanceFilter, ReplacementRelevance[]> = {
  all: ['detailCategory', 'subCategory', 'category', 'compatible'],
  detailCategory: ['detailCategory'],
  subCategory: ['detailCategory', 'subCategory'],
  category: ['detailCategory', 'subCategory', 'category'],
  compatible: ['compatible'],
};

function getReplacementRelevance(exercise: Exercise, replacedExercise: Exercise): ReplacementCandidate['relevance'] {
  if (exercise.detailCategory === replacedExercise.detailCategory) {
    return 'detailCategory';
  }

  if (exercise.subCategory === replacedExercise.subCategory) {
    return 'subCategory';
  }

  if (exercise.category === replacedExercise.category) {
    return 'category';
  }

  return 'compatible';
}

function getReplacementLabel(relevance: ReplacementRelevance, replacedExercise?: Exercise): string {
  if (relevance === 'detailCategory') {
    return replacedExercise ? `Même objectif : ${replacedExercise.detailCategory}` : 'Même objectif';
  }

  if (relevance === 'subCategory') {
    return replacedExercise ? `Même famille : ${replacedExercise.subCategory}` : 'Même famille';
  }

  if (relevance === 'category') {
    return replacedExercise ? `Même thème : ${replacedExercise.category}` : 'Même thème';
  }

  return 'Compatible avec niveau et structures enregistrés';
}

export function getReplacementCandidates({
  exercises,
  replacedSessionExercise,
  sessionExercises,
  levels,
  subStructures,
}: {
  exercises: Exercise[];
  replacedSessionExercise: SessionExercise;
  sessionExercises: SessionExercise[];
  levels: Level[];
  subStructures: string[];
}): ReplacementCandidate[] {
  const excludedExerciseIds = sessionExercises.map((sessionExercise) => sessionExercise.exercise.id);
  const excludedExerciseNames = sessionExercises
    .filter((sessionExercise) => sessionExercise.exercise.id !== replacedSessionExercise.exercise.id)
    .map((sessionExercise) => sessionExercise.exercise.name);
  const candidates = filterExercises(exercises, { levels, subStructures, excludedExerciseIds, excludedExerciseNames });

  return candidates
    .map((exercise) => {
      const relevance = getReplacementRelevance(exercise, replacedSessionExercise.exercise);

      return {
        exercise,
        relevance,
        relevanceLabel: getReplacementLabel(relevance, replacedSessionExercise.exercise),
      };
    })
    .sort((left, right) => {
      const relevanceDiff = REPLACEMENT_WEIGHT[left.relevance] - REPLACEMENT_WEIGHT[right.relevance];
      const levelDiff = LEVEL_RANK[right.exercise.level] - LEVEL_RANK[left.exercise.level];
      const priorityDiff = left.exercise.priority - right.exercise.priority;

      return relevanceDiff || levelDiff || priorityDiff || left.exercise.name.localeCompare(right.exercise.name, 'fr');
    });
}

export function getReplacementRelevanceLabel(relevance: ReplacementRelevanceFilter, replacedExercise?: Exercise): string {
  if (relevance === 'all') {
    return 'Tous';
  }

  return getReplacementLabel(relevance, replacedExercise);
}

export function filterReplacementCandidates(
  candidates: ReplacementCandidate[],
  { query = '', relevance = 'all' }: ReplacementCandidateFilter,
): ReplacementCandidate[] {
  const normalizedQuery = normalizeComparableValue(query);

  return candidates.filter((candidate) => {
    if (!REPLACEMENT_FILTER_RELEVANCE[relevance].includes(candidate.relevance)) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const exercise = candidate.exercise;
    const searchableValues = [
      exercise.name,
      exercise.category,
      exercise.subCategory,
      exercise.detailCategory,
      exercise.level,
      candidate.relevanceLabel,
      ...exercise.subStructures,
      ...exercise.exerciceTypes,
    ];

    return searchableValues.some((value) => normalizeComparableValue(value).includes(normalizedQuery));
  });
}

export function selectClosestExerciseTime(exercise: Exercise, targetDuration: number): ExerciseTime | null {
  let bestTime = exercise.timesExercice[0] ?? null;

  for (const candidateTime of exercise.timesExercice) {
    if (!bestTime) {
      bestTime = candidateTime;
      continue;
    }

    const candidateDiff = Math.abs(candidateTime.duration - targetDuration);
    const bestDiff = Math.abs(bestTime.duration - targetDuration);

    if (candidateDiff < bestDiff || (candidateDiff === bestDiff && candidateTime.duration < bestTime.duration)) {
      bestTime = candidateTime;
    }
  }

  return bestTime;
}

export interface HydratedFavoriteSession {
  exercises: SessionExercise[];
  levels: Level[];
  subStructures: string[];
  missingExerciseNames: string[];
}

export function hydrateFavoriteSession(favoriteSession: FavoriteSession, exercises: Exercise[]): HydratedFavoriteSession {
  const exercisesById = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const missingExerciseNames: string[] = [];
  const hydratedExercises: SessionExercise[] = [];

  for (const favoriteExercise of favoriteSession.exercises) {
    const exercise = exercisesById.get(favoriteExercise.exerciseId);

    if (!exercise) {
      missingExerciseNames.push(favoriteExercise.exerciseName);
      continue;
    }

    const selectedTime =
      exercise.timesExercice.find((time) => time.duration === favoriteExercise.selectedTime.duration) ??
      selectClosestExerciseTime(exercise, favoriteExercise.selectedTime.duration);

    if (!selectedTime) {
      missingExerciseNames.push(favoriteExercise.exerciseName);
      continue;
    }

    hydratedExercises.push({
      exercise,
      selectedTime,
      themeDetailCategory: exercise.detailCategory,
    });
  }

  const highestLevel = getHighestLevel(hydratedExercises.map((sessionExercise) => sessionExercise.exercise.level));

  return {
    exercises: sortSessionExercises(hydratedExercises),
    levels: highestLevel ? getAllowedLevels(highestLevel) : [],
    subStructures: getUniqueOptions(hydratedExercises.flatMap((sessionExercise) => sessionExercise.exercise.subStructures)),
    missingExerciseNames,
  };
}

function getSortWeight(sessionExercise: SessionExercise, mobilityPosition: MobilityPosition): number {
  const { category, subCategory } = sessionExercise.exercise;

  if (subCategory === MOBILITY_SUBCATEGORY) {
    return mobilityPosition === 'start' ? 0 : 90;
  }

  return SORT_ORDER.get(`category:${category}`) ?? SORT_ORDER.get(`subCategory:${subCategory}`) ?? 80;
}

export function sortSessionExercises(exercises: SessionExercise[], mobilityPosition: MobilityPosition = 'end'): SessionExercise[] {
  return [...exercises].sort((left, right) => {
    const orderDiff = getSortWeight(left, mobilityPosition) - getSortWeight(right, mobilityPosition);
    return orderDiff || left.exercise.name.localeCompare(right.exercise.name, 'fr');
  });
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} sec`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (remainingSeconds === 0) {
    return `${minutes} min`;
  }

  return `${minutes} min ${remainingSeconds} sec`;
}

export function getExerciseInstruction(sessionExercise: SessionExercise): string | null {
  const { exercise, selectedTime } = sessionExercise;
  const repetitions = selectedTime.repetitions;
  const series = selectedTime.series;

  if (series <= 1 && repetitions <= 1) {
    return null;
  }

  if (series <= 1) {
    if (exercise.restBtwRepetition === null) {
      return `Réaliser l'exercice ${repetitions} fois durant la séance.`;
    }

    if (selectedTime.restBtwRepetition > 0) {
      return `Réaliser l'exercice ${repetitions} fois avec ${formatDuration(selectedTime.restBtwRepetition)} de repos entre les exercices.`;
    }

    return `Réaliser l'exercice ${repetitions} fois sans repos entre les exercices.`;
  }

  return `Réaliser l'exercice ${repetitions} fois avec ${formatDuration(
    selectedTime.restBtwRepetition,
  )} de repos entre les exercices. Prenez ensuite ${formatDuration(
    selectedTime.restBtwSeries,
  )} de repos et recommencez pour un total de ${series} séries.`;
}

export function getAlertsForSession(sessionExercises: SessionExercise[], alerts: AlertCatalog): Array<{ key: string; text: string }> {
  const alertEntries = new Map(
    Object.entries(alerts).map(([key, text]) => [normalizeComparableValue(key), { key, text }]),
  );
  const selectedAlerts = new Map<string, { key: string; text: string }>();

  for (const sessionExercise of sessionExercises) {
    const { exercise } = sessionExercise;
    const values = [exercise.subCategory, exercise.detailCategory, ...exercise.exerciceTypes, ...exercise.subStructures];

    for (const value of values) {
      const alert = alertEntries.get(normalizeComparableValue(value));

      if (alert) {
        selectedAlerts.set(alert.key, alert);
      }
    }
  }

  return Array.from(selectedAlerts.values());
}

export function getHelpText(help: HelpCatalog, value: string): string | null {
  const normalizedValue = normalizeComparableValue(value);
  const helpEntry = Object.entries(help).find(([key]) => normalizeComparableValue(key) === normalizedValue);

  return helpEntry?.[1] ?? null;
}

export function getWarmupsForSession(sessionExercises: SessionExercise[], warmups: WarmupCatalog): Array<{ key: string; text: string }> {
  const selectedSpecificKeys = new Set<string>();
  const addSpecificKey = (key: string) => {
    if (warmups[key]) {
      selectedSpecificKeys.add(key);
    }
  };

  for (const sessionExercise of sessionExercises) {
    const { exercise } = sessionExercise;
    const comparableSubStructures = exercise.subStructures.map(normalizeComparableValue);
    const comparableTypes = exercise.exerciceTypes.map(normalizeComparableValue);

    if (comparableSubStructures.includes('poutre')) {
      addSpecificKey('hangboard');
    }

    if (
      comparableSubStructures.some((value) => value.includes('bloc') || value.includes('pan') || value.includes('spraywall'))
    ) {
      addSpecificKey('boulder');
    }

    if (comparableSubStructures.includes('voie')) {
      addSpecificKey('route');
    }

    if (
      comparableSubStructures.some((value) => value.includes('barredemusculation') || value.includes('haltere')) ||
      comparableTypes.some((value) => value.includes('lest'))
    ) {
      addSpecificKey('weightlifting');
    }
  }

  if (selectedSpecificKeys.size === 0) {
    addSpecificKey('ground');
  }

  return [
    warmups.cardio ? { key: 'cardio', text: warmups.cardio } : null,
    warmups.mobility ? { key: 'mobility', text: warmups.mobility } : null,
    ...Array.from(selectedSpecificKeys).map((key) => ({ key, text: warmups[key] })),
  ].filter((warmup): warmup is { key: string; text: string } => Boolean(warmup));
}

export function isSessionTooLong(sessionExercises: SessionExercise[]): boolean {
  return getSessionDuration(sessionExercises) > MAX_SESSION_SECONDS;
}
