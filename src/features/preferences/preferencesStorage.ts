import type { TrainingPreferences } from '../../types/session';

export const PREFERENCES_STORAGE_KEY = 'climb-app:user-preferences:v1';
export const LEGACY_PREFERENCES_STORAGE_KEY = 'grimpe-session:preferences:v1';
export const PREFERENCES_CHANGED_EVENT = 'grimpe-session:preferences-changed';

const DEFAULT_PREFERENCES: TrainingPreferences = {
  schemaVersion: 1,
  levelChoice: null,
  structures: [],
  subStructures: [],
  durationMinutes: null,
};

type LegacyTrainingPreferences = Partial<TrainingPreferences> & { version?: unknown };

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function cloneDefaults(): TrainingPreferences {
  return {
    schemaVersion: 1,
    levelChoice: null,
    structures: [],
    subStructures: [],
    durationMinutes: null,
  };
}

function normalizeStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];
}

function readJson(key: string): unknown | null {
  const rawValue = window.localStorage.getItem(key);

  if (!rawValue) {
    return null;
  }

  try {
    return JSON.parse(rawValue) as unknown;
  } catch {
    return null;
  }
}

function isVersionOne(value: unknown): boolean {
  return typeof value === 'object' && value !== null && ('schemaVersion' in value || 'version' in value) &&
    ((value as { schemaVersion?: unknown }).schemaVersion === 1 || (value as { version?: unknown }).version === 1);
}

function normalizePreferences(value: LegacyTrainingPreferences | null): TrainingPreferences {
  if (!value || !isVersionOne(value)) {
    return cloneDefaults();
  }

  return {
    schemaVersion: 1,
    levelChoice: value.levelChoice ?? null,
    structures: normalizeStringArray(value.structures),
    subStructures: normalizeStringArray(value.subStructures),
    durationMinutes: typeof value.durationMinutes === 'number' ? value.durationMinutes : null,
  };
}

function persistPreferences(preferences: TrainingPreferences, notify: boolean): void {
  window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  window.localStorage.removeItem(LEGACY_PREFERENCES_STORAGE_KEY);

  if (notify) {
    window.dispatchEvent(new Event(PREFERENCES_CHANGED_EVENT));
  }
}

export function readPreferences(): TrainingPreferences {
  if (!canUseStorage()) {
    return cloneDefaults();
  }

  const storedPreferences = readJson(PREFERENCES_STORAGE_KEY);

  if (storedPreferences) {
    return normalizePreferences(storedPreferences as LegacyTrainingPreferences);
  }

  const legacyPreferences = normalizePreferences(readJson(LEGACY_PREFERENCES_STORAGE_KEY) as LegacyTrainingPreferences | null);

  if (legacyPreferences.levelChoice || legacyPreferences.structures.length > 0 || legacyPreferences.subStructures.length > 0 || legacyPreferences.durationMinutes !== null) {
    persistPreferences(legacyPreferences, false);
  }

  return legacyPreferences;
}

export function writePreferences(preferences: TrainingPreferences): void {
  if (!canUseStorage()) {
    return;
  }

  persistPreferences(preferences, true);
}

export function updatePreferences(partialPreferences: Partial<Omit<TrainingPreferences, 'schemaVersion'>>): TrainingPreferences {
  const nextPreferences = {
    ...readPreferences(),
    ...partialPreferences,
    schemaVersion: 1 as const,
  };

  writePreferences(nextPreferences);
  return nextPreferences;
}

export function clearPreferences(): TrainingPreferences {
  writePreferences(DEFAULT_PREFERENCES);
  return cloneDefaults();
}
