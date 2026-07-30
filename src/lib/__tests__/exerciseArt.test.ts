import { EXERCISES } from '@/data/exercises';
import { exerciseFrames, exerciseImage } from '@/data/exerciseImages';
import { instructionSteps } from '@/lib/instructionSteps';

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

describe('instructionSteps', () => {
  it('crea un paso por frase', () => {
    expect(instructionSteps('Agarra la barra. Baja al pecho.  ¡Empuja!')).toEqual([
      'Agarra la barra.', 'Baja al pecho.', '¡Empuja!',
    ]);
  });

  it('no parte decimales ni textos de una sola frase', () => {
    expect(instructionSteps('Sube 2.5 cm y mantén')).toEqual(['Sube 2.5 cm y mantén']);
    expect(instructionSteps('  ')).toEqual([]);
  });
});
