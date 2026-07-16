import aideJson from '../../doc/fichiers importants/aide.json';
import alertJson from '../../doc/fichiers importants/alert.json';
import allExercisesJson from '../../doc/fichiers importants/all_exercices.json';
import warmupsJson from '../../doc/echauffements.json';

import type { AlertCatalog, HelpCatalog, RawExercise, WarmupCatalog } from '../types/training';

export const rawExercises = allExercisesJson as RawExercise[];
export const rawAlerts = (alertJson[0] ?? {}) as AlertCatalog;
export const rawHelp = Object.assign({}, ...aideJson) as HelpCatalog;
export const rawWarmups = Object.assign({}, ...warmupsJson) as WarmupCatalog;
