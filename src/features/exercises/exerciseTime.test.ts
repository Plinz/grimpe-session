import { describe, expect, it } from 'vitest';

import { computeExerciseTimes } from './exerciseTime';

describe('computeExerciseTimes', () => {
  it('calcule les durees de repetitions puis de series sans doublons', () => {
    const times = computeExerciseTimes({
      series: { min: 2, max: 3 },
      restBtwSeries: 60,
      repetitions: { min: 6, max: 7 },
      repetitionDuration: 8,
      restBtwRepetition: null,
    });

    expect(times.map((time) => time.duration)).toEqual([156, 172, 264, 288]);
    expect(times[0]).toMatchObject({ series: 2, repetitions: 6 });
  });

  it('garde la premiere combinaison quand deux reglages produisent la meme duree', () => {
    const times = computeExerciseTimes({
      series: { min: 1, max: 2 },
      restBtwSeries: 0,
      repetitions: { min: 1, max: 3 },
      repetitionDuration: 10,
      restBtwRepetition: 0,
    });

    expect(times.map((time) => time.duration)).toEqual([10, 20, 30, 40, 60]);
    expect(times.find((time) => time.duration === 20)).toMatchObject({ series: 1, repetitions: 2 });
  });

  it('rejette les exercices sans duree de repetition calculable', () => {
    expect(
      computeExerciseTimes({
        series: { min: 1, max: 2 },
        restBtwSeries: 60,
        repetitions: { min: 1, max: 2 },
        repetitionDuration: null,
        restBtwRepetition: 30,
      }),
    ).toEqual([]);
  });

  it('applique les valeurs par defaut definies par le cahier des charges', () => {
    const times = computeExerciseTimes({
      series: null,
      restBtwSeries: null,
      repetitions: null,
      repetitionDuration: 45,
      restBtwRepetition: null,
    });

    expect(times).toEqual([
      {
        duration: 45,
        series: 1,
        repetitions: 1,
        repetitionDuration: 45,
        restBtwSeries: 0,
        restBtwRepetition: 0,
      },
    ]);
  });
});
