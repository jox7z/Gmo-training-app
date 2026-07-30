import { parseWorkoutPostMetadata, workoutPostRows } from '@/lib/workoutPostMetadata';

const exercise = (id: string) => ({ exercise_id: id, name: id, working_set_count: 3 });
const pr = (id: string) => ({ exercise_id: id, exercise_name: id, weight_kg: 80, reps: 5 });
const rowsFor = (metadata: unknown) => workoutPostRows(parseWorkoutPostMetadata(metadata));

describe('workoutPostRows', () => {
  it('muestra hasta cuatro y nunca oculta solo uno', () => {
    expect(rowsFor({ exercises: ['a', 'b', 'c', 'd'].map(exercise) })).toMatchObject({ hidden: 0 });
    const five = rowsFor({ exercises: ['a', 'b', 'c', 'd', 'e'].map(exercise) });
    expect(five.rows.map((row) => row.name)).toEqual(['a', 'b', 'c']);
    expect(five.hidden).toBe(2);
  });

  it('mantiene visible el ejercicio con récord sin cambiar el orden', () => {
    const { rows } = rowsFor({ exercises: ['a', 'b', 'c', 'd', 'e'].map(exercise), prs: [pr('e')] });
    expect(rows.map((row) => row.name)).toEqual(['a', 'b', 'e']);
    expect(rows[2].pr?.weightKg).toBe(80);
  });

  it('conserva los récords de posts antiguos sin lista de ejercicios', () => {
    expect(rowsFor({ prs: [pr('a')] }).rows).toMatchObject([{ name: 'a', pr: { reps: 5 } }]);
    expect(rowsFor(null)).toEqual({ rows: [], hidden: 0 });
  });
});
