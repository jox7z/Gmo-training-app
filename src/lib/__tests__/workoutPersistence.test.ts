import { parseWorkoutSnapshot } from '@/lib/workoutPersistence';

const validWorkout = {
  id: 'workout-1',
  startedAt: '2026-07-22T10:00:00.000Z',
  exercises: [
    {
      id: 'entry-1',
      exerciseId: 'bench-press',
      exerciseName: 'Press banca',
      muscleGroup: 'chest',
      sets: [{ id: 'set-1', reps: 8, weightKg: 80, isCompleted: true }],
    },
  ],
};

describe('parseWorkoutSnapshot', () => {
  it('al reabrir conserva lo saltado y el descanso, también "sin tiempo"', () => {
    const exercise = validWorkout.exercises[0];
    const active = {
      ...validWorkout,
      exercises: [
        { ...exercise, id: 'a', restTimerSeconds: 0, skipped: true },
        { ...exercise, id: 'b', restTimerSeconds: 120 },
        { ...exercise, id: 'c', restTimerSeconds: -1, skipped: 'sí' },
      ],
    };
    const restored = parseWorkoutSnapshot(JSON.stringify({ history: [], active })).active;
    expect(restored?.exercises.map((e) => [e.restTimerSeconds, e.skipped])).toEqual([
      [0, true],
      [120, undefined],
      [undefined, undefined],
    ]);
  });

  it('migra totales ausentes desde las series válidas', () => {
    const snapshot = parseWorkoutSnapshot(JSON.stringify({ history: [validWorkout], active: null }));

    expect(snapshot.history[0]).toMatchObject({
      totalReps: 8,
      totalActiveSeconds: 0,
      totalRestSeconds: 0,
    });
    expect(snapshot.recoveredEntries).toBe(0);
  });

  it('descarta workouts incompletos sin exponer objetos corruptos', () => {
    const invalidDate = { ...validWorkout, id: 'workout-invalid-date', startedAt: 'ayer quizá' };
    const snapshot = parseWorkoutSnapshot(
      JSON.stringify({ history: [validWorkout, null, invalidDate], active: {} }),
    );

    expect(snapshot.history).toHaveLength(1);
    expect(snapshot.active).toBeNull();
    expect(snapshot.recoveredEntries).toBe(3);
  });

  it('rechaza un contenedor sin historial', () => {
    expect(() => parseWorkoutSnapshot(JSON.stringify({ active: null }))).toThrow('Formato de historial inválido');
  });

  it('preserva privacidad y metadata de superseries válidas', () => {
    const supersetWorkout = {
      ...validWorkout,
      visibility: 'followers',
      exercises: [
        {
          ...validWorkout.exercises[0],
          supersetGroupId: '9abf5396-48b5-4c98-a647-a15ada1e6450',
          groupRestEnabled: true,
        },
        {
          ...validWorkout.exercises[0],
          id: 'entry-2',
          exerciseId: 'barbell-row',
          exerciseName: 'Remo con barra',
          muscleGroup: 'back',
          supersetGroupId: '9abf5396-48b5-4c98-a647-a15ada1e6450',
          groupRestEnabled: true,
        },
      ],
    };

    const snapshot = parseWorkoutSnapshot(
      JSON.stringify({ history: [supersetWorkout], active: null }),
    );

    expect(snapshot.history[0].visibility).toBe('followers');
    expect(snapshot.history[0].exercises).toHaveLength(2);
    expect(snapshot.history[0].exercises[0]).toMatchObject({
      supersetGroupId: '9abf5396-48b5-4c98-a647-a15ada1e6450',
      groupRestEnabled: true,
    });
    expect(snapshot.history[0].exercises[1]).toMatchObject({
      supersetGroupId: '9abf5396-48b5-4c98-a647-a15ada1e6450',
      groupRestEnabled: true,
    });
  });

  it('disuelve metadata de superserie inválida sin perder el workout', () => {
    const invalidSuperset = {
      ...validWorkout,
      exercises: [
        {
          ...validWorkout.exercises[0],
          supersetGroupId: '9abf5396-48b5-4c98-a647-a15ada1e6450',
          groupRestEnabled: true,
        },
      ],
    };

    const snapshot = parseWorkoutSnapshot(
      JSON.stringify({ history: [invalidSuperset], active: null }),
    );

    expect(snapshot.history).toHaveLength(1);
    expect(snapshot.history[0].exercises[0]).not.toHaveProperty(
      'supersetGroupId',
    );
    expect(snapshot.history[0].exercises[0]).not.toHaveProperty(
      'groupRestEnabled',
    );
  });

  describe('identificadores cortos anteriores a mayo de 2026', () => {
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    const parse = (history: unknown[], active: unknown = null) =>
      parseWorkoutSnapshot(JSON.stringify({ history, active }));

    it('los convierte en UUID para que el servidor los acepte', () => {
      const { history, active, recoveredEntries } = parse(
        [{ ...validWorkout, id: 'inf3cnx2' }],
        { ...validWorkout, id: 'pojaryyo' },
      );
      expect(history[0].id).toMatch(UUID);
      expect(active?.id).toMatch(UUID);
      expect(history[0].exercises).toEqual(validWorkout.exercises);
      expect(recoveredEntries).toBe(0);
    });

    it('da siempre el mismo UUID, para no duplicar el entreno si se reintenta', () => {
      const old = { ...validWorkout, id: 'inf3cnx2' };
      expect(parse([old]).history[0].id).toBe(parse([old]).history[0].id);
    });

    it('no mezcla entrenos distintos', () => {
      const ids = parse([
        { ...validWorkout, id: 'inf3cnx2' },
        { ...validWorkout, id: 'pojaryyo' },
        { ...validWorkout, id: 'inf3cnx2', startedAt: '2026-05-10T10:00:00.000Z' },
      ]).history.map((workout) => workout.id);
      expect(new Set(ids).size).toBe(3);
    });

    it('no los sube como publicados: el servidor nunca los tuvo', () => {
      const old = { ...validWorkout, id: 'inf3cnx2', isPublished: true };
      expect(parse([old]).history[0].isPublished).toBeFalsy();
    });

    it('no toca los entrenos que ya tienen UUID', () => {
      const id = '9abf5396-48b5-4c98-a647-a15ada1e6450';
      const { history } = parse([{ ...validWorkout, id, isPublished: true }]);
      expect(history[0]).toMatchObject({ id, isPublished: true });
    });
  });
});
