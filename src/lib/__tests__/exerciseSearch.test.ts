import { EXERCISES } from '@/data/exercises';
import { searchExercises } from '@/lib/exerciseSearch';

const names = (query: string) => searchExercises(EXERCISES, query).map((item) => item.name);

describe('buscador de ejercicios', () => {
  it('sin texto devuelve la lista tal cual', () => {
    expect(searchExercises(EXERCISES, '  ')).toBe(EXERCISES);
  });

  it('ignora tildes y mayúsculas, y pone primero lo que empieza igual', () => {
    expect(names('SENTADÍLLA')[0]).toMatch(/^Sentadilla/);
    expect(names('sentadilla')).toEqual(names('SENTADÍLLA'));
  });

  it('acepta palabras sueltas en cualquier orden', () => {
    expect(names('banca press')).toContain('Press de banca');
  });

  it('encuentra por músculo, por equipo y por el nombre en inglés', () => {
    expect(searchExercises(EXERCISES, 'gemelos').some((e) => e.muscle === 'calves')).toBe(true);
    expect(searchExercises(EXERCISES, 'mancuernas').length).toBeGreaterThan(5);
    expect(names('bench press')).toContain('Press de banca');
  });

  it('entiende plurales y sinónimos', () => {
    expect(names('sentadillas')).toEqual(expect.arrayContaining(['Sentadilla']));
    expect(names('lagartijas')).toEqual(names('flexiones'));
    expect(names('desplantes').length).toBeGreaterThan(0);
    expect(names('extensiones').length).toBeGreaterThan(1);
    expect(searchExercises(EXERCISES, 'abdominales').some((e) => e.muscle === 'core')).toBe(true);
    expect(searchExercises(EXERCISES, 'pantorrilla').some((e) => e.muscle === 'calves')).toBe(true);
  });

  it('no devuelve nada si no existe', () => {
    expect(names('zzzz')).toEqual([]);
  });
});
