import { useEffect, useState } from 'react';

import {
  PREFERENCES_CHANGED_EVENT,
  readPreferences,
  updatePreferences,
} from './preferencesStorage';

export function usePreferences() {
  const [preferences, setPreferences] = useState(readPreferences);

  useEffect(() => {
    const refreshPreferences = () => setPreferences(readPreferences());

    window.addEventListener('storage', refreshPreferences);
    window.addEventListener(PREFERENCES_CHANGED_EVENT, refreshPreferences);

    return () => {
      window.removeEventListener('storage', refreshPreferences);
      window.removeEventListener(PREFERENCES_CHANGED_EVENT, refreshPreferences);
    };
  }, []);

  const savePreferences = (partialPreferences: Parameters<typeof updatePreferences>[0]) => {
    const nextPreferences = updatePreferences(partialPreferences);
    setPreferences(nextPreferences);
    return nextPreferences;
  };

  return {
    preferences,
    savePreferences,
  };
}
