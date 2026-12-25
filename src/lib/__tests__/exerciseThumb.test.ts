import { EXERCISES, type Exercise } from '@/data/exercises';
import { exerciseImage } from '@/data/exerciseImages';
import { exerciseMuscleMap, muscleMapFor, muscleNames } from '@/lib/exerciseThumb';

function exercise(muscle: Exercise['muscle'], secondary?: Exercise['secondary']): Exercise {
  return {
    id: 'x', name: 'X', muscle, secondary, equipment: 'barbell', isCompound: true, instructions: '',
  };
}

describe('mapa muscular de un ejercicio sin dibujo', () => {
  it('usa la vista donde está el músculo principal', () => {
    for (const muscle of ['chest', 'front_delt', 'lateral_delt', 'biceps', 'quads', 'core'] as const) {
      expect(muscleMapFor(exercise(muscle))?.view).toBe('front');
    }
    for (const muscle of ['back', 'rear_delt', 'triceps', 'hamstrings', 'glutes', 'calves'] as const) {
      expect(muscleMapFor(exercise(muscle))?.view).toBe('back');
    }
  });

  it('separa principales y secundarios y los nombra en orden', () => {
    expect(muscleMapFor(exercise('chest', ['triceps', 'front_delt']))).toEqual({
      view: 'front',
      primary: ['chest'],
      secondary: ['triceps', 'front_delt'],
      label: 'Músculos: pecho, tríceps, hombro frontal',
    });
  });

  it('escribe los músculos como una lista', () => {
    expect(muscleNames(['glutes', 'hamstrings'])).toBe('Glúteos, isquiotibiales');
    expect(muscleNames(['chest'])).toBe('Pecho');
    expect(muscleNames([])).toBe('');
  });

  it('en cuerpo completo resalta los músculos listados y elige la vista mayoritaria', () => {
    const map = muscleMapFor(exercise('full_body', ['back', 'glutes', 'hamstrings', 'quads']));
    expect(map?.primary).toEqual(['back', 'glutes', 'hamstrings', 'quads']);
    expect(map?.secondary).toEqual([]);
    expect(map?.view).toBe('back');
    expect(muscleMapFor(exercise('full_body', ['chest', 'quads', 'core']))?.view).toBe('front');
  });

  it('no inventa mapa sin datos musculares ni para ids desconocidos', () => {
    expect(muscleMapFor(exercise('full_body'))).toBeNull();
    expect(exerciseMuscleMap('no-existe')).toBeNull();
    expect(exerciseMuscleMap(undefined)).toBeNull();
  });

  it('cubre todos los ejercicios del catálogo sin dibujo', () => {
    const undrawn = EXERCISES.filter((e) => exerciseImage(e.id) === undefined);
    expect(undrawn.length).toBeGreaterThan(0);
    for (const e of undrawn) expect(exerciseMuscleMap(e.id)).not.toBeNull();
  });
});
