import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, ScrollView, View, type HostInstance, type ScrollViewInstance } from 'react-native';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { KeyboardDone } from '@/components/workout/KeyboardDone';
import { SetCell, type SetCellHandle } from '@/components/workout/SetCell';
import { resolveRest, restLabel } from '@/lib/restTimer';
import { fromDisplay, toDisplay } from '@/lib/units';
import { detectSetRecord, getPreviousSetValue, type PreviousSetValue } from '@/lib/workoutCompare';
import type { Unit } from '@/store/app';
import { useRestPreference } from '@/store/restPreference';
import type { SetEntry, SetPatch, Workout, WorkoutExercise } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

export interface WorkoutListActions {
  /** Guarda la serie y empieza el descanso. */
  complete: (exIdx: number, setIdx: number) => void;
  /** Quita el ✓ de una serie. */
  reopen: (exIdx: number, setIdx: number) => void;
  edit: (exerciseEntryId: string, setId: string, patch: SetPatch) => void;
  addSet: (exIdx: number) => void;
  openDetails: (exerciseId: string) => void;
  openMenu: (exIdx: number, trigger: HostInstance | number) => void;
  recover: (exIdx: number) => void;
}

interface Props {
  workout: Workout;
  history: Workout[];
  unit: Unit;
  /** Ejercicio que toca: la lista se abre a su altura. */
  currentIndex: number;
  /** Serie que toca, para señalarla. */
  nextSetId?: string;
  bottomInset: number;
  actions: WorkoutListActions;
}

/**
 * Modo lista: todos los ejercicios de hoy con sus series, en una sola pantalla. Va con
 * `memo` y acciones estables porque la pantalla se repinta cada segundo con el reloj.
 */
export const WorkoutListView = memo(function WorkoutListView({
  workout,
  history,
  unit,
  currentIndex,
  nextSetId,
  bottomInset,
  actions,
}: Props) {
  const scroll = useRef<ScrollViewInstance>(null);
  const [opensAt] = useState(currentIndex);
  const placed = useRef(false);
  const reduceMotion = useReduceMotion();
  const viewport = useRef({ top: 0, height: 0 });
  /** Dónde quedó cada bloque, y cada serie dentro del suyo. */
  const [tops] = useState(() => new Map<string, number>());

  /** La serie que toca siempre a la vista: la barra de descanso puede taparla. */
  const reveal = useCallback(() => {
    const owner = workout.exercises.find((entry) => entry.sets.some((set) => set.id === nextSetId));
    const block = owner && tops.get(owner.id);
    const row = nextSetId && tops.get(nextSetId);
    const { top, height } = viewport.current;
    if (typeof block !== 'number' || typeof row !== 'number' || height === 0) return;
    const y = block + row;
    if (y >= top && y + ROW_HEIGHT <= top + height) return;
    scroll.current?.scrollTo({ y: Math.max(0, y - height / 2), animated: !reduceMotion });
  }, [nextSetId, reduceMotion, tops, workout.exercises]);
  const latestReveal = useRef(reveal);
  latestReveal.current = reveal;
  // Solo al cambiar la serie: escribir o desplazarse a mano no mueve la lista.
  useEffect(() => latestReveal.current(), [nextSetId]);

  return (
    <View style={{ flex: 1 }}>
      <KeyboardDone />
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => {
          viewport.current.top = nativeEvent.contentOffset.y;
        }}
        onLayout={({ nativeEvent }) => {
          const { height } = nativeEvent.layout;
          // Se encoge al salir la barra de descanso (el teclado de Android también encoge).
          const restBarIn = placed.current && height < viewport.current.height && !Keyboard.isVisible();
          viewport.current.height = height;
          if (restBarIn) latestReveal.current();
        }}
        contentContainerStyle={{ paddingBottom: bottomInset + spacing.xl }}
      >
        {workout.exercises.map((exercise, index) => (
          <View
            key={exercise.id}
            onLayout={({ nativeEvent }) => {
              const { y } = nativeEvent.layout;
              tops.set(exercise.id, y);
              if (placed.current || index !== opensAt) return;
              placed.current = true;
              if (index > 0) scroll.current?.scrollTo({ y, animated: false });
            }}
          >
            <ExerciseBlock
              exercise={exercise}
              index={index}
              history={history}
              workoutId={workout.id}
              startedAt={workout.startedAt}
              unit={unit}
              // Solo lo recibe su bloque: los demás no se repintan al avanzar.
              nextSetId={exercise.sets.some((set) => set.id === nextSetId) ? nextSetId : undefined}
              tops={tops}
              actions={actions}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
});

const ExerciseBlock = memo(function ExerciseBlock({
  exercise,
  index,
  history,
  workoutId,
  startedAt,
  unit,
  nextSetId,
  tops,
  actions,
}: {
  exercise: WorkoutExercise;
  index: number;
  history: Workout[];
  workoutId: string;
  startedAt: string;
  unit: Unit;
  nextSetId?: string;
  tops: Map<string, number>;
  actions: WorkoutListActions;
}) {
  const { exerciseId, exerciseName, sets, skipped } = exercise;
  const rest = resolveRest(exercise.restTimerSeconds, useRestPreference((state) => state.standard));
  const setCount = sets.length;
  const previous = useMemo(
    () =>
      Array.from({ length: setCount }, (_, position) =>
        getPreviousSetValue(history, { id: workoutId, startedAt }, exerciseId, position),
      ),
    [exerciseId, history, setCount, startedAt, workoutId],
  );
  const records = useMemo(
    () =>
      exercise.sets.map(
        (set, position) =>
          set.isCompleted &&
          detectSetRecord(history, { id: workoutId, exercises: [exercise] }, 0, position) !== null,
      ),
    [exercise, history, workoutId],
  );

  return (
    <View style={{ paddingVertical: spacing.lg, borderBottomWidth: 8, borderBottomColor: colors.bg.elevated }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg }}>
        <PressableScale
          onPress={() => actions.openDetails(exerciseId)}
          accessibilityRole="button"
          accessibilityLabel={`${exerciseName}. Ver información e historial`}
          haptic={false}
          pressScale={0.98}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
        >
          <ExerciseThumb
            exerciseId={exerciseId}
            size={48}
            transition={0}
            decorative
            style={skipped && { opacity: 0.45 }}
          />
          <View style={{ flex: 1 }}>
            <Text weight="bold" tone={skipped ? 'secondary' : 'primary'} numberOfLines={2}>
              {exerciseName}
            </Text>
            <Text variant="caption" tone="secondary" numeric>
              {skipped ? 'Saltado hoy' : `Descanso ${restLabel(rest)}`}
            </Text>
          </View>
        </PressableScale>
        {skipped ? (
          <PressableScale
            onPress={() => actions.recover(index)}
            accessibilityRole="button"
            accessibilityLabel={`Recuperar ${exerciseName}`}
            haptic={false}
            pressScale={0.95}
            style={{ minHeight: 44, justifyContent: 'center', paddingLeft: spacing.sm }}
          >
            <Text weight="bold" tone="brand">
              Recuperar
            </Text>
          </PressableScale>
        ) : (
          <PressableScale
            onPress={(event) => actions.openMenu(index, event.currentTarget)}
            accessibilityRole="button"
            accessibilityLabel={`Opciones de ${exerciseName}`}
            haptic={false}
            pressScale={0.9}
            style={{ width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}
          >
            <Icon name="more" size={22} color={colors.text.secondary} />
          </PressableScale>
        )}
      </View>

      {skipped ? null : (
        <>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[ROW, { marginTop: spacing.md }]}
          >
            <Heading style={{ width: 36 }}>Serie</Heading>
            <Heading style={{ flex: 1, textAlign: 'left' }}>Anterior</Heading>
            <Heading style={{ width: WEIGHT_WIDTH }}>{unit === 'kg' ? 'Kg' : 'Lb'}</Heading>
            <Heading style={{ width: REPS_WIDTH }}>Reps</Heading>
            <View style={{ width: 44 }} />
          </View>
          {sets.map((set, position) => (
            <SetRow
              key={set.id}
              set={set}
              number={position + 1}
              name={exerciseName}
              previous={previous[position]}
              isRecord={records[position]}
              isNext={set.id === nextSetId && !set.isCompleted}
              unit={unit}
              onPlaced={(y) => tops.set(set.id, y)}
              onEdit={(patch) => actions.edit(exercise.id, set.id, patch)}
              onToggle={() =>
                set.isCompleted ? actions.reopen(index, position) : actions.complete(index, position)
              }
            />
          ))}
          <PressableScale
            onPress={() => actions.addSet(index)}
            accessibilityRole="button"
            accessibilityLabel={`Agregar serie a ${exerciseName}`}
            accessibilityHint="Solo hoy; tu rutina no cambia"
            haptic={false}
            pressScale={0.98}
            style={{
              minHeight: 44,
              marginTop: spacing.sm,
              marginHorizontal: spacing.lg,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.bg.elevated,
            }}
          >
            <Text variant="caption" weight="semibold" tone="secondary">
              + Agregar serie
            </Text>
          </PressableScale>
        </>
      )}
    </View>
  );
});

const ROW_HEIGHT = 52;
const WEIGHT_WIDTH = 68;
const REPS_WIDTH = 54;
const ROW = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: spacing.sm,
  paddingHorizontal: spacing.lg,
} as const;

function Heading({ children, style }: { children: string; style: object }) {
  return (
    <Text variant="caption" tone="muted" numberOfLines={1} maxFontSizeMultiplier={1.2} style={[{ textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

function SetRow({
  set,
  number,
  name,
  previous,
  isRecord,
  isNext,
  unit,
  onPlaced,
  onEdit,
  onToggle,
}: {
  set: SetEntry;
  number: number;
  name: string;
  previous: PreviousSetValue | null;
  isRecord: boolean;
  isNext: boolean;
  unit: Unit;
  onPlaced: (y: number) => void;
  onEdit: (patch: SetPatch) => void;
  onToggle: () => void;
}) {
  const weight = useRef<SetCellHandle>(null);
  const reps = useRef<SetCellHandle>(null);
  const done = set.isCompleted;
  const where = `serie ${number} de ${name}`;

  const toggle = () => {
    // Un campo vacío no se guarda con el valor anterior sin que se note.
    const weightValid = weight.current?.commit() ?? true;
    const repsValid = reps.current?.commit() ?? true;
    if (done || (weightValid && repsValid)) onToggle();
  };

  return (
    <View
      onLayout={({ nativeEvent }) => onPlaced(nativeEvent.layout.y)}
      style={[ROW, { minHeight: ROW_HEIGHT, backgroundColor: done ? colors.bg.card : undefined }]}>
      <Text
        weight="bold"
        tone={isNext ? 'brand' : 'primary'}
        numeric
        maxFontSizeMultiplier={1.2}
        style={{ width: 36, textAlign: 'center' }}>
        {number}
      </Text>
      <Text
        variant="caption"
        tone="secondary"
        numeric
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.2}
        accessibilityLabel={previous ? `La vez anterior, ${previousLabel(previous, unit).replace('×', 'por')}` : 'Sin marca anterior'}
        style={{ flex: 1 }}
      >
        {previous ? previousLabel(previous, unit) : '–'}
      </Text>
      <SetCell
        ref={weight}
        label={`${unit === 'kg' ? 'Kilos' : 'Libras'}, ${where}`}
        value={toDisplay(set.weightKg, unit)}
        decimals={unit === 'kg' ? 1 : 0}
        min={0}
        max={toDisplay(1000, unit)}
        width={WEIGHT_WIDTH}
        plain={done}
        onChange={(value) => onEdit({ weightKg: fromDisplay(value, unit) })}
      />
      <SetCell
        ref={reps}
        label={`Repeticiones, ${where}`}
        value={set.reps}
        decimals={0}
        min={1}
        max={999}
        width={REPS_WIDTH}
        plain={done}
        onChange={(value) => onEdit({ reps: value })}
      />
      <PressableScale
        onPress={toggle}
        accessibilityRole="checkbox"
        accessibilityLabel={`${isRecord ? 'Récord. ' : isNext ? 'Te toca. ' : ''}Serie ${number} de ${name} hecha`}
        accessibilityState={{ checked: done }}
        haptic={false}
        pressScale={0.9}
        hitSlop={4}
        style={{
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.sm,
          borderWidth: 2,
          borderColor: isNext ? colors.primary.DEFAULT : 'transparent',
          backgroundColor: isRecord
            ? colors.metal.gold.DEFAULT
            : done
              ? colors.action.DEFAULT
              : colors.bg.track,
        }}
      >
        <Icon
          name={isRecord ? 'trophy' : 'check'}
          size={18}
          color={done ? colors.ink : colors.text.secondary}
        />
      </PressableScale>
    </View>
  );
}

/** "60 × 8", con la unidad en la columna de al lado; sin peso, "10 reps". */
function previousLabel({ weightKg, reps }: PreviousSetValue, unit: Unit): string {
  if (weightKg <= 0) return `${reps} reps`;
  return `${Number(toDisplay(weightKg, unit).toFixed(unit === 'kg' ? 1 : 0))} × ${reps}`;
}
