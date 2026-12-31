import { useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions, type HostInstance } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';

import { Icon } from '@/components/Icon';
import { MascotState } from '@/components/MascotState';
import { MyRoutinesSheet } from '@/components/routines/MyRoutinesSheet';
import { RoutineMenuSheet } from '@/components/routines/RoutineMenuSheet';
import { SessionExerciseRow } from '@/components/routines/SessionExerciseRow';
import { SessionTabs } from '@/components/routines/SessionTabs';
import { WeekStrip } from '@/components/routines/WeekStrip';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { PosterButton } from '@/components/ui/PosterButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useOpenRest, type OpenRest } from '@/components/workout/useOpenRest';
import { exerciseById } from '@/data/exercises';
import { restClock } from '@/lib/restTimer';
import { rotationOrder } from '@/lib/routineSchedule';
import { useToday } from '@/lib/useToday';
import { formatDuration } from '@/lib/units';
import { daysAgoLabel } from '@/lib/weeklyActivity';
import {
  WEEKDAYS,
  buildWeekPlan,
  describeSuggestion,
  hasFixedDays,
  openingWeekday,
  suggestRoutineDay,
  weekdayOf,
} from '@/lib/weeklyPlan';
import { dayHeading, dayTitle } from '@/lib/homeToday';
import { workoutTitle } from '@/lib/workoutHistory';
import { resumePending } from '@/lib/workoutPosition';
import { useAppStore } from '@/store/app';
import { useRoutinesStore, type Routine, type RoutineDay, type Weekday } from '@/store/routines';
import { useWorkoutScreen } from '@/store/workoutScreen';
import { useWorkoutsStore, type Workout } from '@/store/workouts';
import { colors, spacing } from '@/theme/tokens';

/** Ejercicio: la semana en una línea, la sesión elegida y un botón. Lo demás, en el menú. */
export default function Routines() {
  const router = useRouter();
  const routines = useRoutinesStore((s) => s.routines);
  const activeId = useRoutinesStore((s) => s.activeRoutineId);
  const workout = useWorkoutsStore((s) => s.active);
  const today = useToday();
  const [sheet, setSheet] = useState<'routines' | 'menu' | null>(null);
  const [trigger, setTrigger] = useState<HostInstance | number | null>(null);
  const [shownDayId, setShownDayId] = useState<string>();
  const routine = routines.find((r) => r.id === activeId) ?? routines[0] ?? null;

  return (
    <Screen inTabs>
      {routine ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <PressableScale
            onPress={(event) => {
              setTrigger(event.currentTarget);
              setSheet('routines');
            }}
            haptic={false}
            pressScale={0.98}
            accessibilityRole="button"
            accessibilityLabel={`Rutina: ${routine.name}`}
            accessibilityHint="Cambiar, duplicar, borrar o crear rutinas"
            style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
          >
            <Text weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
              {routine.name}
            </Text>
            <View style={{ transform: [{ rotate: '90deg' }] }}>
              <Icon name="chevron-right" size={16} color={colors.text.muted} />
            </View>
          </PressableScale>
          <IconButton
            name="more"
            accessibilityLabel="Opciones de la rutina"
            accessibilityHint="Editar, días, calidad y músculos"
            onPress={(event) => {
              setTrigger(event.currentTarget);
              setSheet('menu');
            }}
            iconColor={colors.text.primary}
            haptic={false}
            style={{ width: 44, height: 44, marginRight: -spacing.sm }}
          />
        </View>
      ) : null}

      {routine ? (
        // Otra rutina, otro día u otro entreno: vuelve a enseñar lo que toca.
        <Week
          key={`${routine.id}:${hasFixedDays(routine.days)}:${today.toDateString()}:${workout?.id ?? ''}`}
          routine={routine}
          today={today}
          workout={workout}
          onShow={setShownDayId}
        />
      ) : workout ? (
        <ActiveSession workout={workout} />
      ) : (
        <MascotState
          title="Construyamos tu primera rutina"
          description="Elige una plantilla o créala desde cero."
          mascotSize={168}
          style={{ marginTop: spacing.xl }}
        >
          <PosterButton title="Elegir plantilla" onPress={() => router.push('/routine/templates')} />
          <Button
            title="Crear desde cero"
            variant="ghost"
            onPress={() => router.push({ pathname: '/routine/[id]', params: { id: 'new' } })}
            fullWidth
          />
        </MascotState>
      )}

      <MyRoutinesSheet
        visible={sheet === 'routines'}
        onClose={() => setSheet(null)}
        returnFocusTarget={trigger}
      />
      {routine ? (
        <RoutineMenuSheet
          visible={sheet === 'menu'}
          routine={routine}
          dayId={shownDayId}
          returnFocusTarget={trigger}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </Screen>
  );
}

function Week({
  routine,
  today,
  workout,
  onShow,
}: {
  routine: Routine;
  today: Date;
  workout: Workout | null;
  onShow: (dayId: string | undefined) => void;
}) {
  const router = useRouter();
  const history = useWorkoutsStore((s) => s.history);
  const goal = useAppStore((s) => s.profile?.weeklyGoalDays ?? 4);
  const daysThisWeek = useAppStore((s) => s.daysThisWeek);
  const fixed = hasFixedDays(routine.days);
  const week = useMemo(() => buildWeekPlan(routine, history, today), [routine, history, today]);
  const rotation = useMemo(() => rotationOrder(routine, history), [routine, history]);
  const suggestion = suggestRoutineDay(routine, history, today);
  // Sin tocar nada se ve lo que toca; con un entreno en marcha, el entreno.
  const [picked, setPicked] = useState<{ weekday?: Weekday; dayId?: string } | null>(null);

  const weekday = picked?.weekday ?? (workout ? weekdayOf(today) : openingWeekday(suggestion, today));
  const entry = week[weekday];
  const rotating = rotation.find(({ day }) => day.id === picked?.dayId) ?? rotation[0];
  const day = fixed ? entry.day : (rotating?.day ?? null);
  const showWorkout = workout !== null && picked === null;

  // En un día de descanso no hay sesión a la vista: se ajusta la sugerida.
  const shownDayId = showWorkout ? workout.routineDayId : (day?.id ?? suggestion?.day.id);
  useEffect(() => onShow(shownDayId), [onShow, shownDayId]);

  // Igual que en Inicio: "pecho", no "Día 1".
  const next =
    suggestion &&
    describeSuggestion({ ...suggestion, day: { ...suggestion.day, name: dayTitle(suggestion.day) } });
  const eyebrow = fixed
    ? entry.isToday
      ? entry.status === 'done'
        ? 'Hoy, hecho'
        : 'Hoy'
      : `${WEEKDAYS[weekday].label}${
          entry.status === 'done' ? ', hecho' : entry.status === 'missed' ? ', pendiente' : ''
        }`
    : rotating === rotation[0]
      ? 'Te toca'
      : rotating?.lastAt
        ? `La hiciste ${daysAgoLabel(rotating.lastAt, today)}`
        : 'Sin hacer todavía';

  return (
    <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
      {fixed ? (
        <WeekStrip
          week={week}
          today={today}
          selected={weekday}
          onSelect={(value) => setPicked({ weekday: value })}
        />
      ) : (
        <View>
          <SessionTabs
            days={rotation.map((item) => item.day)}
            selected={(showWorkout ? workout.routineDayId : rotating?.day.id) ?? ''}
            onSelect={(dayId) => setPicked({ dayId })}
          />
          <Text variant="caption" tone="muted" numeric>
            Esta semana: {daysThisWeek} de {goal}
          </Text>
        </View>
      )}

      {showWorkout ? (
        <ActiveSession workout={workout} />
      ) : day ? (
        <PlannedSession
          eyebrow={eyebrow}
          done={fixed && entry.status === 'done'}
          day={day}
          blocked={workout !== null}
          onStart={() => {
            // Un segundo toque abriría otra pantalla de entreno.
            if (useWorkoutScreen.getState().open) return;
            router.push({
              pathname: '/workout/active',
              params: { routineId: routine.id, dayId: day.id },
            });
          }}
          onEdit={() =>
            router.push({ pathname: '/routine/[id]', params: { id: routine.id, dayId: day.id } })
          }
          onBack={() => setPicked(null)}
        />
      ) : (
        <Heading eyebrow={eyebrow} title="Descanso" detail={(entry.isToday && next) || undefined} />
      )}
    </View>
  );
}

function Heading({
  eyebrow,
  live = false,
  title,
  detail,
}: {
  eyebrow: string;
  live?: boolean;
  title: string;
  detail?: string;
}) {
  const { width } = useWindowDimensions();
  const size = title.length > 14 || width < 360 ? 28 : 36;
  return (
    <View>
      <Text tone={live ? 'brand' : 'secondary'} weight={live ? 'semibold' : 'regular'} numeric>
        {eyebrow}
      </Text>
      <Text
        variant="display"
        accessibilityRole="header"
        numberOfLines={3}
        maxFontSizeMultiplier={1.15}
        style={{ fontSize: size, lineHeight: Math.round(size * 1.24) }}
      >
        {title}
      </Text>
      {detail ? (
        <Text tone="muted" numeric style={{ marginTop: spacing.xs }}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

function PlannedSession({
  eyebrow,
  done,
  day,
  blocked,
  onStart,
  onEdit,
  onBack,
}: {
  eyebrow: string;
  /** Ya se hizo en su día: se puede repetir. */
  done: boolean;
  day: RoutineDay;
  /** Con un entreno en marcha no se puede empezar otro. */
  blocked: boolean;
  onStart: () => void;
  onEdit: () => void;
  onBack: () => void;
}) {
  const sets = day.exercises.reduce((total, exercise) => total + exercise.targetSets, 0);
  const empty = day.exercises.length === 0;

  return (
    <View style={{ gap: spacing.lg }}>
      <Heading
        eyebrow={eyebrow}
        title={dayHeading(day)}
        detail={
          empty
            ? 'Sin ejercicios'
            : `${day.exercises.length} ${day.exercises.length === 1 ? 'ejercicio' : 'ejercicios'} · ${sets} ${sets === 1 ? 'serie' : 'series'}`
        }
      />
      {blocked ? (
        <Button title="Volver al entreno en curso" variant="ghost" onPress={onBack} fullWidth />
      ) : (
        <PosterButton title={empty ? 'Agregar ejercicios' : done ? 'Repetirla' : 'Empezar'} onPress={empty ? onEdit : onStart} />
      )}
      <View>
        {day.exercises.map((exercise) => {
          const { targetSets, targetRepsMin: min, targetRepsMax: max } = exercise;
          const reps = min === max ? `${min}` : `${min}–${max}`;
          return (
            <SessionExerciseRow
              key={exercise.id}
              exerciseId={exercise.exerciseId}
              name={exerciseById(exercise.exerciseId)?.name ?? exercise.exerciseId}
              detail={`${targetSets} × ${reps}`}
              spokenDetail={`${targetSets} series de ${min === max ? min : `${min} a ${max}`}`}
            />
          );
        })}
      </View>
    </View>
  );
}

/** Lo único que cambia cada segundo. Se para si no se ve: otra pestaña o la pantalla de entrenar. */
function LiveHeading({ workout, rest, place }: { workout: Workout; rest: OpenRest | null; place: string }) {
  const focused = useIsFocused();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!focused) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [focused]);

  const since = (from: number) => Math.max(0, Math.floor((now - from) / 1000));
  const clock = rest?.next ? restClock(since(rest.startedAt), rest.countdown) : null;

  return (
    <Heading
      live
      eyebrow={`En curso · ${formatDuration(since(Date.parse(workout.startedAt)))}`}
      // El mismo titular que antes de empezar.
      title={dayHeading({
        name: workoutTitle(workout),
        exercises: workout.exercises.map(({ exerciseId, sets }) => ({ exerciseId, targetSets: sets.length })),
      })}
      detail={clock ? `${clock.label} ${clock.value} · ${place.toLowerCase()}` : place}
    />
  );
}

/** El entreno minimizado, en el mismo sitio donde estaba el botón de empezar. */
function ActiveSession({ workout }: { workout: Workout }) {
  const router = useRouter();
  const rest = useOpenRest();
  const lastEntryId = useWorkoutScreen((state) => state.lastExerciseEntryId);
  const position = rest ? rest.next : resumePending(workout, lastEntryId);
  const current = position ? workout.exercises[position.exIdx] : undefined;
  const place = current && position ? `Serie ${position.setIdx + 1} de ${current.sets.length}` : 'Todo hecho';

  return (
    <View style={{ gap: spacing.lg }}>
      <LiveHeading workout={workout} rest={rest} place={place} />
      <PosterButton
        title="Continuar"
        onPress={() => {
          // Cuenta como abierta ya: un segundo toque abriría otra pantalla de entreno.
          if (useWorkoutScreen.getState().open) return;
          useWorkoutScreen.getState().setOpen(true);
          router.push('/workout/active');
        }}
      />
      <View>
        {workout.exercises.map((exercise) => {
          const done = exercise.sets.filter((set) => set.isCompleted).length;
          return (
            <SessionExerciseRow
              key={exercise.id}
              exerciseId={exercise.exerciseId}
              name={exercise.exerciseName}
              detail={`${done} de ${exercise.sets.length}`}
              spokenDetail={`${done} de ${exercise.sets.length} series hechas`}
              current={exercise === current}
            />
          );
        })}
      </View>
    </View>
  );
}
