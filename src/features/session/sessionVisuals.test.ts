import { describe, expect, it } from 'vitest';

import {
  getCategoryIconName,
  getCategoryTone,
  getDetailCategoryIconName,
  getLevelIconName,
  getLevelStyleName,
  getStructureIconName,
  getSubCategoryIconName,
  getSubStructureIconName,
} from './sessionVisuals';

describe('session visuals', () => {
  it('maps levels to difficulty icons', () => {
    expect(getLevelIconName('Débutant')).toBe('levelBeginner');
    expect(getLevelIconName('Intermédiaire')).toBe('levelIntermediate');
    expect(getLevelIconName('Avancé')).toBe('levelAdvanced');
    expect(getLevelStyleName('Débutant')).toBe('beginner');
    expect(getLevelStyleName('Intermédiaire')).toBe('intermediate');
    expect(getLevelStyleName('Avancé')).toBe('advanced');
  });

  it('maps structures and substructures with normalized labels', () => {
    expect(getStructureIconName('Escalade')).toBe('climb');
    expect(getStructureIconName('Hors Mur')).toBe('wallOff');
    expect(getSubStructureIconName('Bloc')).toBe('boulder');
    expect(getSubStructureIconName('Voie')).toBe('route');
    expect(getSubStructureIconName('Haltères/Kettlebells')).toBe('kettlebell');
    expect(getSubStructureIconName('Barre de musculation')).toBe('barbell');
    expect(getSubStructureIconName('Sangles de Suspension')).toBe('trx');
    expect(getSubStructureIconName('Poutre')).toBe('hangboard');
    expect(getSubStructureIconName('Pan Güllich')).toBe('campus');
    expect(getSubStructureIconName('Lest')).toBe('vest');
  });

  it('uses category tones from the product identity', () => {
    expect(getCategoryTone('Physique')).toBe('physical');
    expect(getCategoryTone('Technique')).toBe('technical');
    expect(getCategoryTone('Mental')).toBe('mental');
    expect(getCategoryTone('Physique', 'Souplesse et mobilité')).toBe('physical');
    expect(getCategoryIconName('Technique')).toBe('technical');
    expect(getSubCategoryIconName('Travail des pieds')).toBe('footwork');
    expect(getSubCategoryIconName('Gainage')).toBe('core');
    expect(getSubCategoryIconName('Selon profil')).toBe('profile');
    expect(getDetailCategoryIconName('Force des doigts', 'Force')).toBe('biceps');
    expect(getDetailCategoryIconName('Transfert de poids', 'Placement du corps')).toBe('bodyPosition');
  });
});
