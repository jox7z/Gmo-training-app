import { EXERCISES } from '@/data/exercises';
import { exerciseFrames, exerciseImage } from '@/data/exerciseImages';
import { EXERCISE_STEPS } from '@/data/exerciseSteps';

describe('ilustraciones de ejercicios', () => {
  it('cubre la mayoría del catálogo con miniatura y posiciones', () => {
    const drawn = EXERCISES.filter((exercise) => exerciseImage(exercise.id) !== undefined);
    expect(drawn.length).toBe(180);
    for (const exercise of drawn) {
      const count = exerciseFrames(exercise.id)?.length;
      expect(count === 1 || count === 2).toBe(true);
    }
  });

  it('deja sin dibujo los ejercicios desconocidos', () => {
    expect(exerciseImage('no-existe')).toBeUndefined();
    expect(exerciseFrames('no-existe')).toBeUndefined();
  });
});

describe('pasos de cada ejercicio', () => {
  it('todos tienen tres o cuatro, de una línea y acabados en punto', () => {
    expect(Object.keys(EXERCISE_STEPS).sort()).toEqual(EXERCISES.map(({ id }) => id).sort());
    for (const steps of Object.values(EXERCISE_STEPS)) {
      expect([3, 4]).toContain(steps.length);
      for (const step of steps) expect(step).toMatch(/^[A-ZÁÉÍÓÚ].{8,74}\.$/);
    }
  });
});
