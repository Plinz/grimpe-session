import type { Level } from '../../types/training';

const labelAliases = new Map<string, string>([
  ['hors mur', 'Hors mur'],
  ['hors-mur', 'Hors mur'],
  ['escalade', 'Escalade'],
  ['bloc', 'Bloc'],
  ['voie', 'Voie'],
  ['pan', 'Pan'],
  ['pan gullich', 'Pan Güllich'],
  ['spraywall/pan', 'Spraywall/Pan'],
  ['poutre', 'Poutre'],
  ['elastique', 'Élastique'],
  ['barre', 'Barre de musculation'],
  ['halteres', 'Haltères'],
  ['halteres/kettlebells', 'Haltères/Kettlebells'],
  ['barre de musculation', 'Barre de musculation'],
  ['trx', 'TRX'],
  ['sangles de suspension', 'TRX'],
  ['aucun materiel', 'Sans équipement'],
  ['sans equipement', 'Sans équipement'],
  ['diedre', 'Dièdre'],
]);

function makeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function normalizeComparableValue(value: string | null | undefined): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase();
}

export function normalizeLabel(value: string | null | undefined): string {
  const compactValue = String(value ?? '').replace(/\s+/g, ' ').trim();
  return labelAliases.get(makeKey(compactValue)) ?? compactValue;
}

export function normalizeStringArray(value: string | string[] | null | undefined): string[] {
  if (Array.isArray(value)) {
    return value.map(normalizeLabel).filter(Boolean);
  }

  const normalized = normalizeLabel(value);
  return normalized ? [normalized] : [];
}

export function normalizeLevel(value: string | null | undefined): Level {
  const key = makeKey(String(value ?? ''));

  if (key === 'avance') {
    return 'Avancé';
  }

  if (key === 'intermediaire') {
    return 'Intermédiaire';
  }

  return 'Débutant';
}
