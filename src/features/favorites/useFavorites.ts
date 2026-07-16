import { useEffect, useState } from 'react';

import type { Exercise } from '../../types/training';
import type { SessionExercise } from '../../types/session';
import {
  addExerciseToFavorites,
  addSessionToFavorites,
  FAVORITES_CHANGED_EVENT,
  findFavoriteSession,
  readFavorites,
  removeExerciseFromFavorites,
  removeSessionFromFavorites,
  writeFavorites,
} from './favoritesStorage';

export function useFavorites() {
  const [favorites, setFavorites] = useState(readFavorites);

  useEffect(() => {
    const refreshFavorites = () => setFavorites(readFavorites());

    window.addEventListener('storage', refreshFavorites);
    window.addEventListener(FAVORITES_CHANGED_EVENT, refreshFavorites);

    return () => {
      window.removeEventListener('storage', refreshFavorites);
      window.removeEventListener(FAVORITES_CHANGED_EVENT, refreshFavorites);
    };
  }, []);

  const favoriteSession = (exercises: SessionExercise[]) => {
    const result = addSessionToFavorites(readFavorites(), exercises);
    writeFavorites(result.favorites);
    setFavorites(result.favorites);
    return result;
  };

  const favoriteExercise = (exercise: Exercise) => {
    const result = addExerciseToFavorites(readFavorites(), exercise);
    writeFavorites(result.favorites);
    setFavorites(result.favorites);
    return result;
  };

  const removeSession = (favoriteSessionId: string) => {
    const nextFavorites = removeSessionFromFavorites(readFavorites(), favoriteSessionId);
    writeFavorites(nextFavorites);
    setFavorites(nextFavorites);
  };

  const removeExercise = (exerciseId: string) => {
    const nextFavorites = removeExerciseFromFavorites(readFavorites(), exerciseId);
    writeFavorites(nextFavorites);
    setFavorites(nextFavorites);
  };

  const isExerciseFavorite = (exerciseId: string): boolean => {
    return favorites.exercises.some((favoriteExercise) => favoriteExercise.exerciseId === exerciseId);
  };

  const getFavoriteSession = (exercises: SessionExercise[]) => {
    return findFavoriteSession(favorites, exercises);
  };

  return {
    favorites,
    favoriteSession,
    favoriteExercise,
    removeSession,
    removeExercise,
    isExerciseFavorite,
    getFavoriteSession,
  };
}
