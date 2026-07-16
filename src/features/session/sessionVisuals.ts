import type { AppIconName } from '../../components/ui/AppIcon';
import type { Level } from '../../types/training';
import { normalizeComparableValue } from '../exercises/normalization';

export type VisualTone = 'neutral' | 'physical' | 'technical' | 'mental' | 'mobility' | 'warning';
export type LevelStyleName = 'beginner' | 'intermediate' | 'advanced';

export function getLevelStyleName(level: Level): LevelStyleName {
  if (level === 'Avancé') {
    return 'advanced';
  }

  if (level === 'Intermédiaire') {
    return 'intermediate';
  }

  return 'beginner';
}

export function getLevelIconName(level: Level): AppIconName {
  if (level === 'Avancé') {
    return 'levelAdvanced';
  }

  if (level === 'Intermédiaire') {
    return 'levelIntermediate';
  }

  return 'levelBeginner';
}

export function getStructureIconName(structure: string): AppIconName {
  const normalized = normalizeComparableValue(structure);

  if (normalized.includes('horsmur')) {
    return 'wallOff';
  }

  return 'climb';
}

export function getSubStructureIconName(subStructure: string): AppIconName {
  const normalized = normalizeComparableValue(subStructure);

  if (normalized.includes('bloc')) {
    return 'boulder';
  }

  if (normalized.includes('sansequipement')) {
    return 'noEquipment';
  }

  if (normalized.includes('voie') || normalized.includes('diedre')) {
    return 'route';
  }

  if (normalized.includes('elastique')) {
    return 'elastic';
  }

  if (normalized.includes('haltere') || normalized.includes('kettlebell')) {
    return 'kettlebell';
  }

  if (normalized.includes('lest')) {
    return 'vest';
  }

  if (normalized.includes('barredemusculation') || normalized === 'barre') {
    return 'barbell';
  }

  if (normalized.includes('trx') || normalized.includes('sanglesdesuspension')) {
    return 'trx';
  }

  if (normalized.includes('swissball') || normalized.includes('ballon')) {
    return 'swissBall';
  }

  if (normalized.includes('gullich')) {
    return 'campus';
  }

  if (normalized.includes('spraywall') || normalized.includes('pan')) {
    return 'spraywall';
  }

  if (normalized.includes('poutre')) {
    return 'hangboard';
  }

  return 'floor';
}

export function getCategoryTone(category: string, subCategory?: string): VisualTone {
  const normalizedCategory = normalizeComparableValue(category);

  if (normalizedCategory.includes('physique')) {
    return 'physical';
  }

  if (normalizedCategory.includes('technique')) {
    return 'technical';
  }

  if (normalizedCategory.includes('mental')) {
    return 'mental';
  }

  return 'neutral';
}

export function getCategoryIconName(category: string, subCategory?: string): AppIconName {
  const tone = getCategoryTone(category, subCategory);

  if (tone === 'physical') {
    return 'physical';
  }

  if (tone === 'technical') {
    return 'technical';
  }

  if (tone === 'mental') {
    return 'brain';
  }

  if (tone === 'mobility') {
    return 'mobility';
  }

  return 'spark';
}

export function getSubCategoryIconName(subCategory: string): AppIconName {
  const normalized = normalizeComparableValue(subCategory);

  if (normalized.includes('travaildespieds')) {
    return 'footwork';
  }

  if (normalized.includes('lecture') || normalized.includes('anticipation')) {
    return 'reading';
  }

  if (normalized.includes('placementducorps')) {
    return 'bodyPosition';
  }

  if (normalized.includes('coordination')) {
    return 'coordination';
  }

  if (normalized.includes('repertoiregestuel')) {
    return 'movement';
  }

  if (normalized.includes('puissance')) {
    return 'power';
  }

  if (normalized.includes('force')) {
    return 'biceps';
  }

  if (normalized.includes('endurance')) {
    return 'endurance';
  }

  if (normalized.includes('gainage')) {
    return 'core';
  }

  if (normalized.includes('antagonistes')) {
    return 'balance';
  }

  if (normalized.includes('souplesse') || normalized.includes('mobilite')) {
    return 'mobility';
  }

  if (normalized.includes('concentration')) {
    return 'focus';
  }

  if (normalized.includes('peur')) {
    return 'fear';
  }

  if (normalized.includes('selonprofil') || normalized.includes('profil')) {
    return 'profile';
  }

  return 'spark';
}

export function getDetailCategoryIconName(detailCategory: string, subCategory?: string): AppIconName {
  const normalized = normalizeComparableValue(detailCategory);
  const normalizedSubCategory = normalizeComparableValue(subCategory);
  const familyIcon = getSubCategoryIconName(subCategory ?? '');

  if (familyIcon !== 'spark') {
    return familyIcon;
  }

  if (normalized.includes('selonprofil') || normalized.includes('profil')) {
    return 'profile';
  }

  if (normalized.includes('doigts') || normalized.includes('contact')) {
    return 'finger';
  }

  if (normalized.includes('tirage') || normalized.includes('bras') || normalized.includes('hautducorps')) {
    return 'pull';
  }

  if (normalized.includes('poussee') || normalized.includes('extension')) {
    return 'push';
  }

  if (normalized.includes('anti') || normalized.includes('rotation') || normalizedSubCategory.includes('gainage')) {
    return 'core';
  }

  if (normalized.includes('pied') || normalized.includes('precision')) {
    return 'footwork';
  }

  if (normalized.includes('lecture') || normalized.includes('anticipation') || normalized.includes('reorganisation')) {
    return 'reading';
  }

  if (normalized.includes('peur') || normalized.includes('chute') || normalized.includes('echec') || normalized.includes('engagement')) {
    return 'fear';
  }

  if (normalized.includes('focus') || normalized.includes('recentrage') || normalized.includes('distractions')) {
    return 'focus';
  }

  if (normalized.includes('visualisation')) {
    return 'visualize';
  }

  if (normalized.includes('equilibre') || normalized.includes('transfert') || normalized.includes('centredegravite') || normalized.includes('hanches')) {
    return 'balance';
  }

  if (normalized.includes('dynamique') || normalized.includes('jete')) {
    return 'power';
  }

  if (normalized.includes('mobilite') || normalized.includes('souplesse')) {
    return 'mobility';
  }

  if (normalized.includes('scapulaire') || normalized.includes('rotateurs') || normalized.includes('tendons')) {
    return 'shoulder';
  }

  if (normalized.includes('continuite') || normalized.includes('endurance') || normalized.includes('resistance') || normalized.includes('aerobie')) {
    return 'endurance';
  }

  if (normalized.includes('opposition')) {
    return 'opposition';
  }

  if (normalized.includes('gestuelle') || normalized.includes('mouvementsmodernes')) {
    return 'movement';
  }

  return getSubCategoryIconName(subCategory ?? detailCategory);
}
