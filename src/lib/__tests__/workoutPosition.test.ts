import {
  exerciseStatus,
  nextPosition,
  openRest,
  resumePending,
  withoutSkipped,
} from '@/lib/workoutPosition';
import { validateWorkoutForFinish } from '@/lib/workoutValidation';
import { useWorkoutsStore } from '@/store/workouts';

import { makeExercise, makeSet, makeWorkout } from './helpers/fixtures';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
}));

/** "xx." = dos series hechas y una pendiente; "-" al final = saltado. */
const build = (...plan: string[]) =>
  makeWorkout({
    exercises: plan.map((text, index) =>
      makeExercise({
        id: `e${index}`,
        ...(text.endsWith('-') ? { skipped: true } : {}),
        sets: [...text.replace('-', '')].map((mark) => makeSet({ isCompleted: mark === 'x' })),
      }),
    ),
  });

describe('recorrido del entreno', () => {
  it('en orden: siguiente serie, siguiente ejercicio y fin', () => {
    expect(nextPosition(build('x.', '..'), 0, 0)).toEqual({ exIdx: 0, setIdx: 1 });
    expect(nextPosition(build('xx', '..'), 0, 1)).toEqual({ exIdx: 1, setIdx: 0 });
    expect(nextPosition(build('xx', 'xx'), 1, 1)).toBeNull();
  });

  it('al volver de minimizar sigue el ejercicio en el que se estaba', () => {
    expect(resumePending(build('x.', '..', '..'), 'e2')).toEqual({ exIdx: 2, setIdx: 0 });
    // Si ya se acabó o se saltó, manda lo de siempre.
    expect(resumePending(build('x.', 'xx', '..'), 'e1')).toEqual({ exIdx: 0, setIdx: 1 });
    expect(resumePending(build('x.', '..-'), 'e1')).toEqual({ exIdx: 0, setIdx: 1 });
  });

  it('encuentra el descanso sin cerrar', () => {
    const workout = build('xx', 'x.');
    expect(openRest(workout)).toBeNull();
    workout.exercises[1].sets[0].restStartedAt = '2026-07-19T12:00:00.000Z';
    expect(openRest(workout)).toEqual({ exIdx: 1, setIdx: 0, startedAt: Date.parse('2026-07-19T12:00:00.000Z') });
  });

  it('lo que se dejó para después vuelve al final', () => {
    // Se empezó por el segundo porque la máquina del primero estaba ocupada.
    expect(nextPosition(build('..', 'xx', '..'), 1, 1)).toEqual({ exIdx: 2, setIdx: 0 });
    expect(nextPosition(build('x.', 'xx', 'xx'), 2, 1)).toEqual({ exIdx: 0, setIdx: 1 });
  });

  it('lo saltado no vuelve a salir', () => {
    expect(nextPosition(build('xx', '..-', '..'), 0, 1)).toEqual({ exIdx: 2, setIdx: 0 });
    expect(nextPosition(build('..-', 'xx'), 1, 1)).toBeNull();
    // Saltado durante su propio descanso: no propone otra serie del mismo.
    expect(nextPosition(build('x..-', '..'), 0, 0)).toEqual({ exIdx: 1, setIdx: 0 });
    expect(exerciseStatus(build('xx-').exercises[0])).toBe('done');
  });

  it('al reabrir sigue en el que estaba a medias', () => {
    expect(resumePending(build('..', 'x.', '..'))).toEqual({ exIdx: 1, setIdx: 1 });
    expect(resumePending(build('..-', '..'))).toEqual({ exIdx: 1, setIdx: 0 });
    expect(resumePending(build('xx', '..-'))).toBeNull();
  });
});

describe('terminar con ejercicios saltados', () => {
  it('quita lo no hecho y conserva las series hechas', () => {
    const finished = withoutSkipped(build('xx', '..-', 'x.-'));
    expect(finished.exercises.map((exercise) => [exercise.id, exercise.sets.length])).toEqual([
      ['e0', 2],
      ['e2', 1],
    ]);
    expect(finished.exercises.some((exercise) => 'skipped' in exercise)).toBe(false);
  });

  it('no avisa de series pendientes por lo saltado', () => {
    expect(validateWorkoutForFinish(build('xx', '..-')).pendingSets).toBe(0);
    expect(validateWorkoutForFinish(build('x.', '..-')).pendingSets).toBe(1);
  });

  it('se marca, se recupera y no llega al historial', () => {
    const store = useWorkoutsStore;
    store.setState({ history: [], active: build('x', '..') });
    store.getState().setSkipped('e1', true);
    expect(store.getState().active?.exercises[1].skipped).toBe(true);
    store.getState().setSkipped('e1', false);
    expect(store.getState().active?.exercises[1].skipped).toBeUndefined();
    store.getState().setSkipped('e1', true);
    expect(store.getState().finishWorkout({ feeling: 'good' })?.exercises).toHaveLength(1);
    expect(store.getState().history[0].exercises.map((exercise) => exercise.id)).toEqual(['e0']);
  });
});
