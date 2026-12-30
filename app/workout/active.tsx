import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, View, Pressable, Alert, Dimensions, ScrollView, type ScrollViewInstance, Modal, FlatList, type HostInstance } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { PosterButton } from '@/components/ui/PosterButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { colors, spacing, radius } from '@/theme/tokens';
import { useRoutinesStore, RoutineDay } from '@/store/routines';
import { useWorkoutsStore, type SetPatch, Workout, WorkoutExercise } from '@/store/workouts';
import { useWorkoutScreen, workoutSession, type LivePr } from '@/store/workoutScreen';
import { useWorkoutView } from '@/store/workoutView';
import { useAppStore, LOCAL_USER_ID } from '@/store/app';
import { useAchievementsStore, type UnlockedAchievement } from '@/store/achievements';
import { AchievementUnlockModal } from '@/components/achievements/AchievementUnlockModal';
import { exerciseById, EXERCISES, MUSCLE_FILTER_GROUPS, MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '@/data/exercises';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import { formatDuration, fromDisplay, formatWeight } from '@/lib/units';
import { Icon } from '@/components/Icon';
import { useQueryClient } from '@tanstack/react-query';
import { workoutHistoryKeys } from '@/lib/queries/workouts';
import { saveWorkout } from '@/lib/repos/workouts';
import { refreshRankPoints } from '@/lib/workoutSync';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  detectSetRecord,
  getPreviousSetValue,
} from '@/lib/workoutCompare';
import { WorkoutHeader } from '@/components/workout/WorkoutHeader';
import { SetProgressPills } from '@/components/workout/SetProgressPills';
import { RestRing } from '@/components/workout/RestRing';
import { RestTimerPicker } from '@/components/workout/RestTimerPicker';
import { Chip } from '@/components/ui/Chip';
import { adjustRest, formatRest, resolveRest, REST_STEP, spokenRest } from '@/lib/restTimer';
import { useRestPreference } from '@/store/restPreference';
import { RestPuzzle } from '@/components/workout/RestPuzzle';
import { PrCelebration } from '@/components/workout/PrCelebration';
import { LivePrBanner } from '@/components/workout/LivePrBanner';
import {
  validateSetForCompletion,
  validateWorkoutForFinish,
} from '@/lib/workoutValidation';
import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { gmoGainsForStreak, gmoLine, summaryHero, wearsTankAt } from '@/lib/gmoScenes';
import { rankChange } from '@/lib/rankProgress';
import { weeklyTrainingProgress, type WeeklyTrainingProgress } from '@/lib/weeklyStreak';
import { dayTitle } from '@/lib/homeToday';
import { uuidv4 } from '@/lib/ids';
import { runHapticSafely } from '@/lib/haptics';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { RestMascotCoach } from '@/components/workout/RestMascotCoach';
import { SaveWorkoutForm } from '@/components/workout/SaveWorkoutForm';
import { WorkoutExerciseList } from '@/components/workout/WorkoutExerciseList';
import { ExerciseMenuSheet } from '@/components/workout/ExerciseMenuSheet';
import { SetEditor } from '@/components/workout/SetEditor';
import { WorkoutListView, type WorkoutListActions } from '@/components/workout/WorkoutListView';
import { WorkoutRestBar } from '@/components/workout/WorkoutRestBar';
import {
  exerciseStatus,
  findSet,
  firstPending,
  nextExercise,
  nextPosition,
  resumePending,
  type WorkoutPosition,
} from '@/lib/workoutPosition';
import { WorkoutMetric } from '@/components/workout/WorkoutMetric';
import { PointsSummary, type PointsStatus } from '@/components/workout/PointsSummary';

import { duration as motionDuration, spring as motionSpring } from '@/theme/motion';

/** Tiempo máximo esperando a que el servidor confirme los puntos del entreno. */
const POINTS_CONFIRM_TIMEOUT_MS = 15_000;

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

/** `save`: la sesión ya está guardada y falta decidir nombre, foto y quién la ve. */
type Phase = 'warmup' | 'set' | 'rest' | 'save' | 'summary';

/** "piernas" → "Piernas". */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function parseRestStartedAt(value: string | undefined): number | null {
  if (!value) return null;
  const startedAt = new Date(value).getTime();
  return Number.isFinite(startedAt) ? startedAt : null;
}

// Etiqueta de grupo muscular sin acoplarse al tipo estricto de MuscleGroup.
function muscleLabel(muscleGroup: string): string | undefined {
  return (MUSCLE_GROUP_LABELS as Record<string, string>)[muscleGroup];
}

function getResumePosition(active: Workout): {
  exIdx: number;
  setIdx: number;
  phase: Extract<Phase, 'set' | 'rest'>;
  /** La posición es de una serie hecha con datos imposibles, que hay que corregir. */
  repair?: boolean;
} {
  // Snapshots creados antes de la validación inmediata pueden contener una
  // serie marcada completa con datos inválidos. Se abre el editor primero para
  // que el usuario pueda repararla y terminar la sesión sin quedar bloqueado.
  for (let exerciseIndex = 0; exerciseIndex < active.exercises.length; exerciseIndex += 1) {
    const invalidCompletedSetIndex = active.exercises[exerciseIndex].sets.findIndex(
      (set) => set.isCompleted && validateSetForCompletion(set).length > 0,
    );
    if (invalidCompletedSetIndex >= 0) {
      return { exIdx: exerciseIndex, setIdx: invalidCompletedSetIndex, phase: 'set', repair: true };
    }
  }

  for (let exerciseIndex = 0; exerciseIndex < active.exercises.length; exerciseIndex += 1) {
    const openRestSetIndex = active.exercises[exerciseIndex].sets.findIndex(
      (set) => set.isCompleted && parseRestStartedAt(set.restStartedAt) !== null,
    );
    if (openRestSetIndex >= 0) {
      return { exIdx: exerciseIndex, setIdx: openRestSetIndex, phase: 'rest' };
    }
  }

  const pending = resumePending(active, useWorkoutScreen.getState().lastExerciseEntryId);
  if (pending) return { ...pending, phase: 'set' };

  const lastExerciseIndex = Math.max(0, active.exercises.length - 1);
  const lastSetIndex = Math.max(
    0,
    (active.exercises[lastExerciseIndex]?.sets.length ?? 1) - 1,
  );
  return { exIdx: lastExerciseIndex, setIdx: lastSetIndex, phase: 'rest' };
}

export default function ActiveWorkout() {
  const { routineId, dayId } = useLocalSearchParams<{ routineId?: string; dayId?: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const profile = useAppStore((s) => s.profile);
  const addWorkoutDay = useAppStore((s) => s.addWorkoutDay);
  const addPoints = useAppStore((s) => s.addPoints);

  const routines = useRoutinesStore((s) => s.routines);
  const active = useWorkoutsStore((s) => s.active);
  const history = useWorkoutsStore((s) => s.history);
  const routine =
    routines.find((item) => item.id === routineId) ??
    routines.find((item) =>
      item.days.some((routineDay) => routineDay.id === active?.routineDayId),
    );
  // La sesión se elige antes de entrar (Inicio o Ejercicio); aquí no se vuelve a preguntar.
  const day =
    routine?.days.find((d) => d.id === (active?.routineDayId ?? dayId)) ?? routine?.days[0];

  const startWorkout = useWorkoutsStore((s) => s.startWorkout);
  const updateSetById = useWorkoutsStore((s) => s.updateSetById);
  const completeSetAndCarryWeightById = useWorkoutsStore(
    (s) => s.completeSetAndCarryWeightById,
  );
  const finishWorkout = useWorkoutsStore((s) => s.finishWorkout);
  const cancelWorkout = useWorkoutsStore((s) => s.cancelWorkout);
  const swapExercise = useWorkoutsStore((s) => s.swapExercise);
  const setRestTimer = useWorkoutsStore((s) => s.setRestTimer);
  const setSkipped = useWorkoutsStore((s) => s.setSkipped);
  const addSet = useWorkoutsStore((s) => s.addSet);
  const removeSet = useWorkoutsStore((s) => s.removeSet);

  const initialResumePosition = active ? getResumePosition(active) : null;
  const [phase, setPhase] = useState<Phase>(initialResumePosition?.phase ?? 'warmup');
  const viewMode = useWorkoutView((s) => s.mode);
  const setViewMode = useWorkoutView((s) => s.setMode);
  /** Ejercicio que se está cambiando, y el que tiene abierto su menú en la lista. */
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const [menuIdx, setMenuIdx] = useState<number | null>(null);
  const [menuTrigger, setMenuTrigger] = useState<HostInstance | number | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [summaryWorkout, setSummaryWorkout] = useState<Workout | null>(null);
  const [unlockQueue, setUnlockQueue] = useState<UnlockedAchievement[]>([]);
  const [pointsBefore, setPointsBefore] = useState(0);
  const [pointsStatus, setPointsStatus] = useState<PointsStatus>('pending');
  const [weeklyBefore, setWeeklyBefore] = useState<WeeklyTrainingProgress | null>(null);
  const [exIdx, setExIdx] = useState(initialResumePosition?.exIdx ?? 0);
  const [setIdx, setSetIdx] = useState(initialResumePosition?.setIdx ?? 0);
  const [restStartedAt, setRestStartedAt] = useState<number | null>(null);
  const [restElapsed, setRestElapsed] = useState(0);
  // ±15 s: solo cambia el descanso en marcha, identificado por su inicio.
  const { livePr, celebrated, setLivePr, endCelebration } = useWorkoutScreen();
  const adjusted = useWorkoutScreen((s) => s.adjusted);
  const setAdjusted = useWorkoutScreen((s) => s.setAdjusted);
  const setScreenOpen = useWorkoutScreen((s) => s.setOpen);
  const [warmupStartedAt, setWarmupStartedAt] = useState<number | null>(null);
  const [warmupElapsed, setWarmupElapsed] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const restoredWorkoutId = useRef<string | null>(null);
  const latestActions = useRef<
    | (WorkoutListActions &
        Record<'details' | 'swap' | 'removeLastSet', (exIdx: number) => void>)
    | null
  >(null);
  const listActions = useMemo<WorkoutListActions>(
    () => ({
      complete: (exercise, set) => latestActions.current?.complete(exercise, set),
      reopen: (exercise, set) => latestActions.current?.reopen(exercise, set),
      edit: (exerciseId, setId, patch) => latestActions.current?.edit(exerciseId, setId, patch),
      addSet: (exercise) => latestActions.current?.addSet(exercise),
      openDetails: (exerciseId) => latestActions.current?.openDetails(exerciseId),
      openMenu: (exercise, trigger) => latestActions.current?.openMenu(exercise, trigger),
      recover: (exercise) => latestActions.current?.recover(exercise),
    }),
    [],
  );
  const reduceMotion = useReduceMotion();

  // Transición breve de fase. Sin sweep, halo ni splash.
  const heroScale   = useRef(new Animated.Value(1)).current;
  const heroOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      heroScale.stopAnimation();
      heroOpacity.stopAnimation();
      heroScale.setValue(1);
      heroOpacity.setValue(1);
      return;
    }

    heroScale.setValue(0.98);
    heroOpacity.setValue(0);

    const animation = Animated.parallel([
      Animated.spring(heroScale, {
        toValue: 1,
        damping: motionSpring.enter.damping,
        stiffness: motionSpring.enter.stiffness,
        mass: motionSpring.enter.mass,
        useNativeDriver: true,
      }),
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: motionDuration.fast,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [
    heroOpacity,
    heroScale,
    phase,
    reduceMotion,
  ]);

  // Mientras esta pantalla exista no hace falta la barra del entreno minimizado.
  useEffect(() => {
    setScreenOpen(true);
    return () => setScreenOpen(false);
  }, [setScreenOpen]);
  const currentEntryId = active?.exercises[exIdx]?.id;
  useEffect(() => {
    if (currentEntryId) useWorkoutScreen.getState().setLastExercise(currentEntryId);
  }, [currentEntryId]);

  // Start warmup timer on mount
  useEffect(() => {
    const now = Date.now();
    setWarmupStartedAt(now);
    setWarmupElapsed(0);
  }, []);

  // Un descanso persistido gana prioridad sobre la primera serie pendiente.
  // Sin timestamp abierto no se inventa un descanso nuevo al restaurar.
  useEffect(() => {
    if (!active || restoredWorkoutId.current === active.id) return;
    const position = getResumePosition(active);
    restoredWorkoutId.current = active.id;
    setExIdx(position.exIdx);
    setSetIdx(position.setIdx);
    setPhase(position.phase);
    if (position.phase === 'rest') {
      const storedStartedAt = parseRestStartedAt(
        active.exercises[position.exIdx]?.sets[position.setIdx]?.restStartedAt,
      );
      setRestStartedAt(storedStartedAt);
      setRestElapsed(
        storedStartedAt !== null
          ? Math.max(0, Math.floor((Date.now() - storedStartedAt) / 1000))
          : 0,
      );
    } else {
      setRestStartedAt(null);
      setRestElapsed(0);
    }
  }, [active]);

  // Warmup ticker
  useEffect(() => {
    if (phase !== 'warmup' || !warmupStartedAt) return;
    const t = setInterval(() => {
      setWarmupElapsed(Math.floor((Date.now() - warmupStartedAt) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [phase, warmupStartedAt]);

  // Rest ticker
  useEffect(() => {
    if (phase !== 'rest' || restStartedAt === null) return;
    const t = setInterval(() => {
      setRestElapsed(
        Math.max(0, Math.floor((Date.now() - restStartedAt) / 1000)),
      );
    }, 1000);
    return () => clearInterval(t);
  }, [phase, restStartedAt]);

  const ownRest = active?.exercises[exIdx]?.restTimerSeconds;
  const restTimer = resolveRest(ownRest, useRestPreference((s) => s.standard));
  const countdown =
    restTimer === undefined
      ? undefined
      : adjusted && adjusted.startedAt === restStartedAt
        ? adjusted.seconds
        : restTimer;

  const next = active ? nextPosition(active, exIdx, setIdx) : null;
  const hasNext = next !== null;

  // El aviso y la vibración del final los lleva `RestWatcher`, que sigue vivo al minimizar.

  // Tiempo activo de la serie, medido por detrás. Solo vale si se hizo entera a la vista en
  // "una a una": al minimizar o pasar por la lista queda sin medir, mejor que a medias.
  const openSet = phase === 'set' ? active?.exercises[exIdx]?.sets[setIdx] : undefined;
  const openSetId = openSet && !openSet.isCompleted ? openSet.id : null;
  useEffect(() => {
    const known = workoutSession.openSet;
    if (openSetId === null) workoutSession.openSet = null;
    else if (viewMode === 'list') workoutSession.openSet = { id: openSetId, startedAt: null };
    else if (known?.id !== openSetId) {
      workoutSession.openSet = { id: openSetId, startedAt: Date.now() };
    }
  }, [openSetId, viewMode]);
  useEffect(
    () => () => {
      if (workoutSession.openSet) workoutSession.openSet.startedAt = null;
    },
    [],
  );

  // Total workout timer
  useEffect(() => {
    if (!active || phase === 'summary') return;
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(active.startedAt).getTime()) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [active, phase]);

  // Ejercicios ya presentes en la sesión — se excluyen del modal de cambio.
  const usedExerciseIds = useMemo(
    () => active?.exercises.map((e) => e.exerciseId) ?? [],
    [active?.exercises],
  );

  // Progreso global por ejercicio para la barra segmentada del header.
  // Antes de empezar (warmup) no hay workout activo → barra oculta.
  const segments = useMemo(
    () =>
      active
        ? active.exercises.filter((e, i) => i === exIdx || exerciseStatus(e) !== 'skipped').map((e) => ({
            done: e.sets.filter((s) => s.isCompleted).length,
            total: e.sets.length,
          }))
        : [],
    [active, exIdx],
  );

  // ---- derived state ----
  const currentEx = active?.exercises[exIdx];
  const currentSet = currentEx?.sets[setIdx];
  // Sin los saltados, igual que la barra. El actual cuenta aunque se salte en su descanso.
  const counted =
    active?.exercises.filter((e, i) => i === exIdx || exerciseStatus(e) !== 'skipped') ?? [];
  const totalEx = counted.length;
  const exerciseNumber = currentEx ? counted.indexOf(currentEx) + 1 : 0;
  const workingSetIndex = currentEx
    ? currentEx.sets
        .slice(0, setIdx)
        .filter((candidate) => !candidate.isWarmup).length
    : -1;
  const previousSet =
    viewMode === 'guided' && active && currentEx && currentSet && !currentSet.isWarmup
      ? getPreviousSetValue(
          history,
          active,
          currentEx.exerciseId,
          workingSetIndex,
        )
      : null;

  if (!profile || (!active && !summaryWorkout && (!routine || !day))) {
    return (
      <Screen>
        <Text>Cargando workout...</Text>
      </Screen>
    );
  }

  if ((phase === 'set' || phase === 'rest') && !active) {
    return (
      <Screen>
        <Text>Cargando workout...</Text>
      </Screen>
    );
  }

  // ---- handlers ----

  /** Coloca la pantalla donde toca seguir según lo guardado. */
  const resumeAt = (workout: Workout) => {
    const position = getResumePosition(workout);
    const startedAt =
      position.phase === 'rest'
        ? parseRestStartedAt(
            workout.exercises[position.exIdx]?.sets[position.setIdx]?.restStartedAt,
          )
        : null;
    setExIdx(position.exIdx);
    setSetIdx(position.setIdx);
    setPhase(position.phase);
    setRestStartedAt(startedAt);
    setRestElapsed(
      startedAt !== null ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0,
    );
  };

  /** Lo que se hizo la última vez en cada serie, para empezar desde ahí. */
  const previousFor = (exerciseId: string, position: number) =>
    getPreviousSetValue(
      history,
      { id: active?.id ?? '', startedAt: new Date().toISOString() },
      exerciseId,
      position,
    );

  const handleWarmupDone = () => {
    if (active) {
      resumeAt(active);
      return;
    }
    if (!routine || !day?.exercises.length) return;
    startWorkout({
      routineDayId: day.id,
      routineName: `${routine.name} · ${day.name}`,
      exercises: day.exercises.map((e) => {
        const ex = exerciseById(e.exerciseId);
        const isBodyweight = ex?.equipment === 'bodyweight';
        return {
          id: '',
          exerciseId: e.exerciseId,
          exerciseName: ex?.name ?? e.exerciseId,
          muscleGroup: ex?.muscle ?? 'core',
          restTimerSeconds: e.restTimerSeconds,
          sets: Array.from({ length: e.targetSets }, (_, position) => {
            const previous = previousFor(e.exerciseId, position);
            return {
              id: uuidv4(),
              reps: previous?.reps ?? e.targetRepsMin,
              weightKg: previous?.weightKg ?? (isBodyweight ? 0 : 20),
              isCompleted: false,
            };
          }),
        };
      }),
    });
    workoutSession.clear();
    setLivePr(null);
    setExIdx(0);
    setSetIdx(0);
    setPhase('set');
  };

  /** Guarda una serie y empieza su descanso. En la lista puede ser cualquiera. */
  const completeSet = (exerciseIndex: number, setIndex: number) => {
    const latestExercise = useWorkoutsStore.getState().active?.exercises[exerciseIndex];
    const latestSet = latestExercise?.sets[setIndex];
    if (!latestExercise || !latestSet) return;
    const wasCompleted = latestSet.isCompleted;
    const hasInvalidDuration =
      latestSet.durationSeconds !== undefined &&
      (!Number.isFinite(latestSet.durationSeconds) || latestSet.durationSeconds < 0);
    const setToValidate = hasInvalidDuration
      ? { ...latestSet, durationSeconds: undefined }
      : latestSet;
    if (hasInvalidDuration) {
      // `durationSeconds` no es editable. Los snapshots antiguos que
      // contengan un valor imposible se sanea a "sin dato" para no bloquear.
      updateSetById(latestExercise.id, latestSet.id, {
        durationSeconds: undefined,
      });
    }
    const setErrors = validateSetForCompletion(setToValidate);
    if (setErrors.length) {
      Alert.alert('Revisa la serie', setErrors.join('\n'));
      return;
    }

    if (wasCompleted) {
      const repairedWorkout = useWorkoutsStore.getState().active;
      if (!repairedWorkout) return;
      resumeAt(repairedWorkout);
      return;
    }

    const timed = workoutSession.openSet;
    if (timed?.id === latestSet.id && timed.startedAt !== null) {
      updateSetById(latestExercise.id, latestSet.id, {
        durationSeconds: Math.max(0, Math.round((Date.now() - timed.startedAt) / 1000)),
      });
    }
    // En la lista se puede marcar otra serie sin haber cerrado el descanso anterior.
    if (phase === 'rest') captureRest();
    const latestWorkout = useWorkoutsStore.getState().active;
    if (!latestWorkout) return;
    const record = detectSetRecord(history, latestWorkout, exerciseIndex, setIndex, true);
    if (record) {
      setLivePr({
        setId: latestSet.id,
        exerciseName: latestExercise.exerciseName,
        weightKg: latestSet.weightKg,
        reps: latestSet.reps,
        record,
      });
    } else {
      setLivePr(null);
    }
    void runHapticSafely(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    const startedAt = Date.now();
    // El peso pasa a la serie siguiente solo si hoy lo pusiste tú. Si es el de la última
    // vez, cada serie conserva el suyo: 60, 70 y 80 no se vuelven 60, 60 y 60.
    const { editedSets, carryingSets } = workoutSession;
    const carries = carryingSets.has(latestSet.id);
    const following = latestExercise.sets
      .slice(setIndex + 1)
      .find((entry) => !entry.isWarmup && !entry.isCompleted);
    if (carries && following && !editedSets.has(following.id)) carryingSets.add(following.id);
    const protectedSetIds = carries ? [...editedSets] : latestExercise.sets.map(({ id }) => id);
    const didComplete = completeSetAndCarryWeightById(
      latestExercise.id,
      latestSet.id,
      new Date(startedAt).toISOString(),
      protectedSetIds,
    );
    if (!didComplete) return;
    setExIdx(exerciseIndex);
    setSetIdx(setIndex);
    setRestStartedAt(startedAt);
    setRestElapsed(0);
    setPhase('rest');
  };

  // Cambia el ejercicio actual SOLO para esta sesión (máquina ocupada, etc.).
  // La rutina guardada no se modifica.
  const handleSwapSelect = (newExerciseId: string) => {
    if (swapIdx === null) return;
    setSwapIdx(null);
    const restingSetId = currentSet?.id;
    const newIdx = swapExercise(swapIdx, newExerciseId);
    const latest = useWorkoutsStore.getState().active;
    const swapped = latest?.exercises[newIdx];
    swapped?.sets.forEach((set, position) => {
      const previous = previousFor(newExerciseId, position);
      if (previous) {
        updateSetById(swapped.id, set.id, { reps: previous.reps, weightKg: previous.weightKg });
      }
    });
    if (phase === 'rest') {
      // El descanso sigue en su serie, aunque el cambio la haya movido de sitio.
      const position = restingSetId && latest ? findSet(latest, restingSetId) : null;
      if (position) {
        setExIdx(position.exIdx);
        setSetIdx(position.setIdx);
      }
      return;
    }
    setLivePr(null);
    setExIdx(newIdx);
    setSetIdx(0);
  };

  /** Edición de una serie abierta. Lo escrito a mano no se pisa al arrastrar el peso. */
  const editSet = (exerciseEntryId: string, setId: string, patch: SetPatch) => {
    workoutSession.editedSets.add(setId);
    if (patch.weightKg !== undefined) workoutSession.carryingSets.add(setId);
    updateSetById(exerciseEntryId, setId, patch);
  };

  /** Quita el ✓ de una serie; si era la que descansaba, el descanso termina. */
  const reopenSet = (exerciseIndex: number, setIndex: number) => {
    const exercise = active?.exercises[exerciseIndex];
    const set = exercise?.sets[setIndex];
    if (!exercise || !set) return;
    updateSetById(exercise.id, set.id, {
      isCompleted: false,
      restStartedAt: undefined,
      restAfterSeconds: undefined,
      durationSeconds: undefined,
    });
    // Corregirla y volver a marcarla puede ser otro récord.
    if (livePr?.setId === set.id) setLivePr(null);
    if (phase === 'rest' && exerciseIndex === exIdx && setIndex === setIdx) {
      goTo({ exIdx: exerciseIndex, setIdx: setIndex });
    }
  };

  const removeLastSet = (exerciseIndex: number) => {
    const sets = active?.exercises[exerciseIndex]?.sets;
    if (!sets || sets.length < 2 || sets[sets.length - 1].isCompleted) return;
    removeSet(exerciseIndex, sets.length - 1);
    // Era la serie que tocaba: se busca la siguiente.
    if (phase === 'set' && exerciseIndex === exIdx && setIdx === sets.length - 1) {
      const latest = useWorkoutsStore.getState().active;
      if (latest) resumeAt(latest);
    }
  };

  const changeRest = (exercise: WorkoutExercise, seconds: number | undefined) => {
    if (exercise === currentEx) setAdjusted(null);
    setRestTimer(exercise.id, seconds);
  };

  const adjustCurrentRest = (delta: number) => {
    if (countdown === undefined || restStartedAt === null) return;
    setAdjusted({
      startedAt: restStartedAt,
      seconds: adjustRest(countdown, delta, restElapsed),
    });
  };

  const captureRest = () => {
    const restingExercise =
      useWorkoutsStore.getState().active?.exercises[exIdx];
    const restingSet = restingExercise?.sets[setIdx];
    const storedStartedAt = parseRestStartedAt(restingSet?.restStartedAt);
    if (!restingExercise || !restingSet || storedStartedAt === null) return;

    const secs = Math.max(0, Math.round((Date.now() - storedStartedAt) / 1000));
    updateSetById(restingExercise.id, restingSet.id, {
      restAfterSeconds: secs,
      restStartedAt: undefined,
    });
  };

  /** Cierra el descanso, si lo hay, y abre la serie indicada. */
  const goTo = (position: WorkoutPosition) => {
    if (phase === 'rest') captureRest();
    setLivePr(null);
    setRestStartedAt(null);
    setRestElapsed(0);
    setExIdx(position.exIdx);
    setSetIdx(position.setIdx);
    setPhase('set');
  };

  const goToExercise = (index: number) => {
    setListOpen(false);
    const exercise = active?.exercises[index];
    if (!exercise) return;
    if (exercise.skipped) setSkipped(exercise.id, false);
    AccessibilityInfo.announceForAccessibility(`Ahora ${exercise.exerciseName}`);
    const latest = useWorkoutsStore.getState().active;
    const position = latest && firstPending(latest, index);
    if (position && !(phase === 'set' && index === exIdx)) goTo(position);
  };

  const toggleSkip = (index: number) => {
    const exercise = active?.exercises[index];
    if (!active || !exercise) return;
    // Recuperar, saltar otro o saltar durante el descanso no mueve la pantalla.
    if (exercise.skipped || index !== exIdx || phase !== 'set') {
      setSkipped(exercise.id, !exercise.skipped);
      AccessibilityInfo.announceForAccessibility(
        `${exercise.exerciseName}, ${exercise.skipped ? 'recuperado' : 'saltado'}`,
      );
      return;
    }
    const following = nextExercise(active, exIdx);
    if (following && following.exIdx !== exIdx) {
      setSkipped(exercise.id, true);
      goTo(following);
      AccessibilityInfo.announceForAccessibility(
        `${exercise.exerciseName}, saltado. Ahora ${active.exercises[following.exIdx].exerciseName}`,
      );
      return;
    }
    // No queda otro ejercicio: saltar este es terminar.
    const started = active.exercises.some((item) => item.sets.some((set) => set.isCompleted));
    const ask = () =>
      started
        ? Alert.alert('Es lo último que te queda', '¿Lo saltas y terminas el entreno?', [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Saltar y terminar',
              onPress: () => {
                setSkipped(exercise.id, true);
                finalize();
              },
            },
          ])
        : Alert.alert(
            'Aún no hiciste ninguna serie',
            'Es el único ejercicio que queda. Recupera otro en la lista, o descarta el entreno con Terminar.',
          );
    // iOS no muestra una alerta mientras la lista se está cerrando.
    if (listOpen) {
      setListOpen(false);
      setTimeout(ask, 400);
    } else ask();
  };

  const finalize = () => {
    const current = useWorkoutsStore.getState().active;
    if (!current) return;
    const validation = validateWorkoutForFinish(current);
    if (!validation.canFinish) {
      const repairPosition = getResumePosition(current);
      if (repairPosition.repair) {
        setExIdx(repairPosition.exIdx);
        setSetIdx(repairPosition.setIdx);
        setPhase('set');
      }
      Alert.alert('Revisa el entrenamiento', validation.errors.slice(0, 3).join('\n'));
      return;
    }
    if (phase === 'rest') captureRest();
    // Solo lectura: la semana tal como estaba antes de este entreno.
    const historyBefore = useWorkoutsStore.getState().history;
    const goalDays = useAppStore.getState().profile?.weeklyGoalDays;
    const startedAt = useWorkoutsStore.getState().active?.startedAt;
    // La racha "antes" se mide en la semana en que empezó el entreno: si cruza el
    // domingo a medianoche, medirla al terminar daría una subida de brazos falsa.
    const progressBefore: WeeklyTrainingProgress = {
      ...weeklyTrainingProgress(historyBefore, goalDays),
      streakWeeks: weeklyTrainingProgress(
        historyBefore,
        goalDays,
        startedAt ? new Date(startedAt) : undefined,
      ).streakWeeks,
    };
    const finished = finishWorkout({ feeling: 'good' });
    if (finished) {
      addWorkoutDay();
      const remote = isSupabaseConfigured && profile.id !== LOCAL_USER_ID;
      setPointsBefore(useAppStore.getState().profile?.rankPoints ?? 0);
      setWeeklyBefore(progressBefore);
      setPointsStatus(remote ? 'pending' : 'settled');
      if (!remote) addPoints(10);
      void runHapticSafely(() =>
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      );
      setSummaryWorkout(finished);
      setPhase(remote ? 'save' : 'summary');

      // Reevalúa logros con el historial ya actualizado y encola los nuevos
      // para celebrarlos sobre la pantalla de resumen.
      const newUnlocks = useAchievementsStore.getState().sync({
        history: useWorkoutsStore.getState().history,
        weeklyGoalDays: useAppStore.getState().profile?.weeklyGoalDays,
      });
      if (newUnlocks.length) setUnlockQueue(newUnlocks);
      if (remote) {
        // Si la red se cuelga, la tarjeta de puntos no puede quedarse en "Sumando puntos…":
        // pasado el plazo se muestra "se actualizarán"; la subida sigue su curso.
        const pointsTimer = setTimeout(
          () => setPointsStatus((s) => (s === 'pending' ? 'unconfirmed' : s)),
          POINTS_CONFIRM_TIMEOUT_MS,
        );
        saveWorkout(profile.id, finished)
          .then(() => {
            // El entreno ya está guardado: si esto falla, se verá al reabrir.
            refreshRankPoints(profile.id)
              .then((applied) => setPointsStatus(applied ? 'settled' : 'unconfirmed'))
              .catch(() => setPointsStatus('unconfirmed'))
              .finally(() => clearTimeout(pointsTimer));
            queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
            queryClient.invalidateQueries({ queryKey: workoutHistoryKeys.all });
          })
          .catch((e: unknown) => {
            clearTimeout(pointsTimer);
            setPointsStatus('failed');
            console.warn('[Workouts] Subida pendiente.', e);
            Alert.alert(
              'Guardado en este teléfono',
              'No pudimos subir tu entreno. Lo reintentaremos la próxima vez que abras la app.',
            );
          });
      }
    }
  };

  // Disponible en cualquier momento de la sesión, no solo tras la última serie.
  const requestFinish = () => {
    const current = useWorkoutsStore.getState().active;
    if (!current) return;
    const validation = validateWorkoutForFinish(current);
    if (validation.completedWorkingSets === 0) {
      Alert.alert('Aún no hiciste ninguna serie', 'Guarda al menos una para terminar.', [
        { text: 'Descartar entreno', style: 'destructive', onPress: confirmDiscard },
        { text: 'Seguir', style: 'cancel' },
      ]);
      return;
    }
    if (!validation.canFinish) {
      const repairPosition = getResumePosition(current);
      if (repairPosition.repair) {
        setExIdx(repairPosition.exIdx);
        setSetIdx(repairPosition.setIdx);
        setPhase('set');
      }
      Alert.alert('Revisa el entrenamiento', validation.errors.slice(0, 3).join('\n'));
      return;
    }
    const pendingMessage = validation.warnings.length
      ? `\n\n${validation.warnings.join(' ')}`
      : '';
    Alert.alert(
      'Terminar entrenamiento',
      `¿Confirmas que terminaste?${pendingMessage}`,
      [
        { text: 'Descartar', style: 'destructive', onPress: confirmDiscard },
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sí, terminar', onPress: finalize },
      ],
    );
  };

  const handleRestConfirm = () => {
    if (next) goTo(next);
    else requestFinish();
  };

  /** Sale sin terminar: antes de empezar cierra; después queda minimizado en la barra. */
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const confirmDiscard = () =>
    Alert.alert('¿Descartar el entreno?', 'Se borra todo lo que anotaste hoy.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          cancelWorkout();
          leave();
        },
      },
    ]);

  const openDetails = (exerciseId: string) => router.push(`/exercise/${exerciseId}` as Href);

  /** Cierra el menú y actúa después: iOS no abre otra hoja ni alerta mientras una baja. */
  const fromMenu = (action: 'details' | 'swap' | 'removeLastSet' | 'recover') => {
    if (menuIdx === null) return;
    const index = menuIdx;
    setMenuIdx(null);
    setTimeout(() => latestActions.current?.[action](index), 400);
  };

  // La lista recibe siempre las mismas funciones y estas leen lo último de cada render.
  latestActions.current = {
    complete: completeSet,
    reopen: reopenSet,
    edit: editSet,
    addSet,
    openDetails,
    openMenu: (index, trigger) => {
      setMenuTrigger(trigger);
      setMenuIdx(index);
    },
    recover: toggleSkip,
    details: (index) => {
      const exercise = active?.exercises[index];
      if (exercise) openDetails(exercise.exerciseId);
    },
    swap: setSwapIdx,
    removeLastSet,
  };

  // Next button label for rest screen
  const nextLabel = !next
    ? 'Terminar'
    : next.exIdx === exIdx
      ? 'Siguiente serie'
      : 'Siguiente ejercicio';

  // ---- header context text ----
  let headerContext = routine?.name ?? active?.routineName ?? 'Entrenamiento';
  const listView = viewMode === 'list' && (phase === 'set' || phase === 'rest') && active !== null;
  const listNext = phase === 'rest' ? next : { exIdx, setIdx };
  const listNextSetId = listNext ? active?.exercises[listNext.exIdx]?.sets[listNext.setIdx]?.id : undefined;
  // Un récord de otro descanso no se vuelve a enseñar al regresar de minimizar.
  const restPr = phase === 'rest' && livePr?.setId === currentSet?.id ? livePr : null;
  const celebrating = restPr !== null && !celebrated;
  if (listView) {
    headerContext = day?.name ?? headerContext;
  } else if (phase === 'set') {
    // El nombre ya va al lado del dibujo.
    headerContext = `${SCREEN_WIDTH < 360 ? '' : 'Ejercicio '}${exerciseNumber} de ${totalEx}`;
  } else if (phase === 'rest') {
    // El número va primero: es lo que se pierde si el nombre no cabe.
    headerContext = `${exerciseNumber}/${totalEx} · ${currentEx?.exerciseName ?? ''}`;
  }

  // ---- render ----

  if (phase === 'save' && summaryWorkout) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg.base, paddingTop: insets.top }}>
        <ScreenHeader title="Guardar entreno" showBack={false} border />
        <SaveWorkoutForm
          workout={summaryWorkout}
          userId={profile.id}
          onSaved={(message) => {
            toast.show({ message, tone: 'success' });
            setPhase('summary');
          }}
          onSkip={() => setPhase('summary')}
        />
      </View>
    );
  }

  if (phase === 'summary' && summaryWorkout) {
    const canPublish =
      isSupabaseConfigured &&
      profile.id !== LOCAL_USER_ID &&
      !history.find((w) => w.id === summaryWorkout.id)?.isPublished;

    return (
      <>
        <Summary
          workout={summaryWorkout}
          profile={profile}
          playMascot={unlockQueue.length === 0}
          pointsBefore={pointsBefore}
          pointsStatus={pointsStatus}
          weeklyBefore={weeklyBefore}
          onClose={() => router.dismissTo('/(tabs)')}
          onPublish={canPublish ? () => setPhase('save') : null}
        />
        <AchievementUnlockModal
          queue={unlockQueue}
          visible={unlockQueue.length > 0}
          onClose={() => setUnlockQueue([])}
        />
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={celebrating}
        importantForAccessibility={celebrating ? 'no-hide-descendants' : 'auto'}
      >
      {/* Header: close + contexto + chip de tiempo + barra de progreso global */}
      <View style={{ paddingTop: insets.top + spacing.md, paddingBottom: spacing.sm }}>
        <WorkoutHeader
          context={headerContext}
          elapsedLabel={active && phase !== 'summary' ? formatDuration(elapsed) : null}
          segments={segments}
          onOpenList={active && !listView && (phase === 'set' || phase === 'rest') ? () => setListOpen(true) : null}
          view={
            active && (phase === 'set' || phase === 'rest')
              ? { mode: viewMode, onToggle: () => setViewMode(listView ? 'guided' : 'list') }
              : null
          }
          onClose={leave}
          canMinimize={active !== null && phase !== 'warmup'}
          onFinish={active && phase !== 'warmup' ? requestFinish : null}
        />
      </View>

      <View style={{ height: 1, backgroundColor: colors.border }} />

      {listView && active ? (
        <View style={{ flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
          <WorkoutListView
            workout={active}
            history={history}
            unit={profile.unit}
            currentIndex={exIdx}
            nextSetId={listNextSetId}
            bottomInset={phase === 'rest' ? 0 : insets.bottom}
            actions={listActions}
          />
          {phase === 'rest' ? (
            <WorkoutRestBar
              elapsed={restElapsed}
              countdown={countdown}
              hasNext={hasNext}
              bottomInset={insets.bottom}
              onAdjust={adjustCurrentRest}
              onConfirm={handleRestConfirm}
            />
          ) : null}
        </View>
      ) : (
      <Animated.View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
          minHeight: 0,
          opacity: heroOpacity,
          transform: [{ scale: heroScale }],
          paddingHorizontal: spacing.lg,
          justifyContent: 'space-between',
          paddingBottom: insets.bottom + spacing.xl,
          paddingTop: spacing.xl,
        }}
      >
        {phase === 'warmup' && routine && day && (
          <WarmupPhase
            elapsed={warmupElapsed}
            day={day}
            name={sentence(dayTitle(day))}
            onDone={handleWarmupDone}
          />
        )}

        {phase === 'set' && currentEx && currentSet && (
          <SetEditor
            // Otra serie, otros campos: un número a medio escribir no pasa a la siguiente.
            key={currentSet.id}
            exercise={currentEx}
            set={currentSet}
            setIndex={setIdx}
            muscle={muscleLabel(currentEx.muscleGroup)}
            previousSet={previousSet}
            unit={profile.unit}
            onWeightChange={(value) =>
              editSet(currentEx.id, currentSet.id, { weightKg: fromDisplay(value, profile.unit) })
            }
            onPlateWeightApply={(weightKg) => editSet(currentEx.id, currentSet.id, { weightKg })}
            onRepsChange={(reps) => editSet(currentEx.id, currentSet.id, { reps })}
            onSwap={() => setSwapIdx(exIdx)}
            onSkip={() => toggleSkip(exIdx)}
            onOpenDetails={() => openDetails(currentEx.exerciseId)}
            onSave={() => completeSet(exIdx, setIdx)}
          />
        )}

        {phase === 'rest' && active && currentEx && currentSet && (
          <RestPhase
            elapsed={restElapsed}
            countdown={countdown}
            restTimer={restTimer}
            ownRest={ownRest}
            onChangeTimer={(seconds) => changeRest(currentEx, seconds)}
            onAdjust={adjustCurrentRest}
            nextLabel={nextLabel}
            next={
              next
                ? {
                    exercise: active.exercises[next.exIdx],
                    setNumber: next.setIdx + 1,
                    totalSets: active.exercises[next.exIdx].sets.length,
                  }
                : null
            }
            currentExercise={currentEx}
            currentSetIdx={setIdx}
            completedSets={active.exercises.reduce(
              (total, ex) => total + ex.sets.filter((s) => s.isCompleted).length,
              0,
            )}
            livePr={restPr}
            mascotPaused={celebrating}
            unit={profile.unit}
            onDismissLivePr={() => setLivePr(null)}
            onConfirm={handleRestConfirm}
          />
        )}
      </Animated.View>
      )}

      </View>

      <WorkoutExerciseList
        visible={listOpen}
        exercises={active?.exercises ?? []}
        currentIndex={exIdx}
        onClose={() => setListOpen(false)}
        onGo={goToExercise}
        onToggleSkip={toggleSkip}
      />

      <ExerciseMenuSheet
        exercise={(menuIdx === null ? undefined : active?.exercises[menuIdx]) ?? null}
        returnFocusTarget={menuTrigger}
        onClose={() => setMenuIdx(null)}
        onOpenDetails={() => fromMenu('details')}
        onChangeRest={(seconds) => {
          const exercise = menuIdx === null ? undefined : active?.exercises[menuIdx];
          if (exercise) changeRest(exercise, seconds);
        }}
        onSwap={() => fromMenu('swap')}
        onRemoveLastSet={() => fromMenu('removeLastSet')}
        onSkip={() => fromMenu('recover')}
      />

      {/* Cambio de ejercicio solo para esta sesión */}
      <SwapExerciseModal
        visible={swapIdx !== null}
        currentExerciseId={(swapIdx === null ? undefined : active?.exercises[swapIdx])?.exerciseId ?? ''}
        usedExerciseIds={usedExerciseIds}
        onClose={() => setSwapIdx(null)}
        onSelect={handleSwapSelect}
      />

      {restPr && celebrating ? (
        <PrCelebration
          key={restPr.setId}
          exerciseName={restPr.exerciseName}
          weightKg={restPr.weightKg}
          reps={restPr.reps}
          record={restPr.record}
          unit={profile.unit}
          gains={gains}
          onDone={endCelebration}
        />
      ) : null}
    </View>
  );
}

// ---- Phase components ----

function WarmupPhase({
  elapsed,
  day,
  name,
  onDone,
}: {
  elapsed: number;
  day: RoutineDay;
  name: string;
  onDone: () => void;
}) {
  const isEmptyDay = !day.exercises.length;
  const previewExercises = day.exercises.slice(0, 4);
  const extraCount = day.exercises.length - previewExercises.length;

  return (
    <>
      <View>
        <Text variant="caption" weight="semibold" tone="muted">
          Hoy
        </Text>
        <Text variant="title" weight="black" numberOfLines={2} accessibilityRole="header">
          {name}
        </Text>
      </View>

      {/* Cronómetro y preview abiertos: el espacio crea la jerarquía. */}
      <View style={{ flex: 1, justifyContent: 'center', paddingVertical: spacing.lg }}>
        <View style={{ paddingVertical: spacing.xl }}>
          <Text
            variant="caption"
            weight="semibold"
            tone="muted"
            style={{
              textAlign: 'center',
              marginBottom: spacing.sm,
            }}
          >
            Calentamiento
          </Text>
          <Text
            variant="metricLg"
            numeric
            style={{
              color: colors.text.primary,
              textAlign: 'center',
            }}
          >
            {formatRest(elapsed)}
          </Text>

          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.lg }} />

          {/* Lo que toca hoy */}
          <View style={{ gap: spacing.sm }}>
            {previewExercises.map((e) => (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <ExerciseThumb exerciseId={e.exerciseId} size={40} />
                <Text weight="semibold" style={{ flex: 1 }} numberOfLines={1}>
                  {exerciseById(e.exerciseId)?.name ?? e.exerciseId}
                </Text>
                <Text variant="caption" tone="muted">
                  {e.targetSets} series
                </Text>
              </View>
            ))}
            {extraCount > 0 && (
              <Text variant="caption" tone="muted" style={{ textAlign: 'center', marginTop: spacing.xs }}>
                +{extraCount} más
              </Text>
            )}
          </View>
        </View>
      </View>

      {isEmptyDay ? (
        <Text
          variant="caption"
          tone="secondary"
          style={{ textAlign: 'center', marginBottom: spacing.md }}
        >
          Este día no tiene ejercicios. Agrégalos en tu rutina.
        </Text>
      ) : null}
      <PosterButton title="Empezar" disabled={isEmptyDay} onPress={onDone} />
    </>
  );
}

// ---- Swap exercise modal (cambio solo para esta sesión) ----

function SwapExerciseModal({
  visible,
  currentExerciseId,
  usedExerciseIds,
  onClose,
  onSelect,
}: {
  visible: boolean;
  currentExerciseId: string;
  usedExerciseIds: string[];
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  const current = exerciseById(currentExerciseId);
  const defaultGroup = useMemo(
    () => MUSCLE_FILTER_GROUPS.find((g) => current && g.muscles.includes(current.muscle))?.id ?? 'all',
    [current],
  );
  const [group, setGroup] = useState(defaultGroup);

  // Cada vez que se abre, arranca filtrado por el músculo del ejercicio actual.
  useEffect(() => {
    if (visible) setGroup(defaultGroup);
  }, [visible, defaultGroup]);

  const filtered = useMemo(() => {
    const g = MUSCLE_FILTER_GROUPS.find((x) => x.id === group);
    let list = EXERCISES.filter(
      (e) => e.id !== currentExerciseId && !usedExerciseIds.includes(e.id),
    );
    if (g && g.muscles.length > 0) {
      list = list.filter((e) => g.muscles.includes(e.muscle));
    }
    if (current) {
      // Mismo músculo exacto primero: son los reemplazos más naturales.
      list = [...list].sort(
        (a, b) => Number(b.muscle === current.muscle) - Number(a.muscle === current.muscle),
      );
    }
    return list;
  }, [group, currentExerciseId, usedExerciseIds, current]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg.overlay, justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: colors.bg.base,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            height: '85%',
            padding: spacing.lg,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="title">Cambiar ejercicio</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Icon name="close" size={18} color={colors.text.muted} />
            </Pressable>
          </View>
          <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>
            Solo para esta sesión — tu rutina queda igual.
          </Text>

          {/* Filtros de grupo muscular */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: spacing.md, flexGrow: 0 }}
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {MUSCLE_FILTER_GROUPS.map((g) => {
              const active = g.id === group;
              return (
                <Pressable
                  key={g.id}
                  onPress={() => setGroup(g.id)}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 14,
                    borderRadius: radius.sm,
                    backgroundColor: active ? colors.action.DEFAULT : colors.bg.elevated,
                    borderWidth: 1,
                    borderColor: active ? colors.action.DEFAULT : colors.border,
                  }}
                >
                  <Text variant="caption" weight="bold" tone={active ? 'ink' : 'secondary'}>
                    {g.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <FlatList
            data={filtered}
            keyExtractor={(e) => e.id}
            style={{ marginTop: spacing.md, flex: 1 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const sameMuscle = current && item.muscle === current.muscle;
              return (
                <Pressable onPress={() => onSelect(item.id)}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      minHeight: 64,
                      paddingVertical: spacing.sm,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                    }}
                  >
                      <ExerciseThumb exerciseId={item.id} size={48} />
                      <View style={{ flex: 1 }}>
                        <Text weight="semibold" numberOfLines={1}>{item.name}</Text>
                        <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
                          {MUSCLE_GROUP_LABELS[item.muscle]} · {EQUIPMENT_LABELS[item.equipment]}
                        </Text>
                      </View>
                      {sameMuscle && (
                        <View
                          style={{
                            paddingHorizontal: spacing.sm,
                            paddingVertical: 3,
                            borderRadius: radius.sm,
                            backgroundColor: colors.bg.raised,
                          }}
                        >
                          <Text variant="caption" weight="semibold" tone="secondary">
                            Equivalente
                          </Text>
                        </View>
                      )}
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

function RestPhase({
  elapsed,
  countdown,
  restTimer,
  ownRest,
  onChangeTimer,
  onAdjust,
  nextLabel,
  next,
  currentExercise,
  currentSetIdx,
  completedSets,
  livePr,
  mascotPaused,
  unit,
  onDismissLivePr,
  onConfirm,
}: {
  elapsed: number;
  /** Descanso en marcha, con sus ajustes; sin valor no hay cuenta atrás. */
  countdown: number | undefined;
  /** Descanso que aplica: el del ejercicio o el estándar. */
  restTimer: number | undefined;
  /** El propio del ejercicio, si tiene. */
  ownRest: number | undefined;
  onChangeTimer: (seconds: number | undefined) => void;
  onAdjust: (delta: number) => void;
  nextLabel: string;
  next: { exercise: WorkoutExercise; setNumber: number; totalSets: number } | null;
  currentExercise: WorkoutExercise;
  currentSetIdx: number;
  completedSets: number;
  livePr: LivePr | null;
  /** GMO espera quieto mientras otro celebra el récord delante. */
  mascotPaused: boolean;
  unit: 'kg' | 'lb';
  onDismissLivePr: () => void;
  onConfirm: () => void;
}) {
  // Pills de lo que viene; si era la última serie del workout, mostramos el
  // ejercicio actual ya completo.
  const pillsEx = next ? next.exercise : currentExercise;
  const pillsTotal = next ? next.totalSets : currentExercise.sets.length;
  const pillsCurrent = next ? next.setNumber - 1 : currentSetIdx;
  const pillsCompleted = pillsEx.sets.filter((s) => s.isCompleted).length;
  // Se fija al entrar: cerrar el aviso de récord no debe reiniciar a GMO.
  const [gmo] = useState(() => {
    const scene = livePr
      ? ('record' as const)
      : wearsTankAt(completedSets)
        ? ('tank' as const)
        : ('rest' as const);
    return { scene, phrase: gmoLine(scene, completedSets) };
  });
  const gains = gmoGainsForStreak(useAppStore((s) => s.streakWeeks));
  const scroll = useRef<ScrollViewInstance>(null);
  const viewport = useRef(0);
  // "Ruta" vive dentro de la fase: al terminar el descanso se desmonta y se cierra.
  const [puzzleOpen, setPuzzleOpen] = useState(false);
  const [puzzleTrigger, setPuzzleTrigger] = useState<HostInstance | number | null>(null);
  // Y si la pantalla pierde el foco (otra ruta encima), también se cierra.
  useFocusEffect(useCallback(() => () => setPuzzleOpen(false), []));
  // Al cumplirse el descanso se cierra sola; se puede volver a abrir a propósito.
  const finished = countdown !== undefined && elapsed >= countdown;
  useEffect(() => {
    if (finished) setPuzzleOpen(false);
  }, [finished]);

  return (
    <>
      {/* Arriba: label + pills de la serie que viene */}
      <View>
        <View>
          <Text
            variant="heading"
            tone="muted"
            style={{
              textAlign: 'center',
              marginBottom: spacing.md,
            }}
          >
            Descanso
          </Text>
          {/* Flotante: no desplaza el reloj ni el botón de fase. */}
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Jugar a Ruta"
            onPress={(event) => {
              setPuzzleTrigger(event.currentTarget);
              setPuzzleOpen(true);
            }}
            style={{
              position: 'absolute',
              top: -spacing.sm,
              right: 0,
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="route" size={22} color={colors.text.secondary} />
          </PressableScale>
        </View>
        <SetProgressPills total={pillsTotal} current={pillsCurrent} completedCount={pillsCompleted} />
        {livePr && (
          <View style={{ marginTop: spacing.md }}>
            <LivePrBanner
              key={livePr.setId}
              exerciseName={livePr.exerciseName}
              weightKg={livePr.weightKg}
              reps={livePr.reps}
              record={livePr.record}
              unit={unit}
              onDismiss={onDismissLivePr}
            />
          </View>
        )}
      </View>

      <ScrollView
        ref={scroll}
        onLayout={({ nativeEvent }) => {
          viewport.current = nativeEvent.layout.height;
        }}
        style={{ flex: 1, alignSelf: 'stretch', minHeight: 0 }}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: spacing.sm,
        }}
        showsVerticalScrollIndicator={false}
      >
        <RestMascotCoach
          phrase={gmo.phrase}
          scene={gmo.scene}
          gains={gains}
          play={!mascotPaused}
          // En pantallas bajas cede sitio para que los ±15 s se vean sin deslizar.
          mascotSize={SCREEN_HEIGHT < 640 ? 72 : Math.max(104, Math.min(144, SCREEN_HEIGHT * 0.16))}
          style={{ paddingVertical: spacing.sm }}
        />
        <RestRing
          elapsed={elapsed}
          countdown={countdown}
          size={Math.max(152, Math.min(200, SCREEN_HEIGHT * 0.23))}
        />
        <RestTimerControls
          restTimer={restTimer}
          ownRest={ownRest}
          finished={finished}
          onOpened={(bottom) => {
            // En pantallas bajas los tiempos se abren bajo el borde: se acercan solos.
            const hidden = bottom - viewport.current;
            if (hidden > 0) scroll.current?.scrollTo({ y: hidden, animated: false });
          }}
          onChangeTimer={onChangeTimer}
          onAdjust={onAdjust}
        />

        <View
          style={{
            alignSelf: 'stretch',
            marginTop: spacing.lg,
            paddingTop: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          {next ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <ExerciseThumb exerciseId={next.exercise.exerciseId} size={44} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" tone="muted">
                  Siguiente
                </Text>
                <Text weight="semibold" numberOfLines={1}>
                  {next.exercise.exerciseName}
                </Text>
              </View>
              <Text variant="caption" tone="secondary" numeric>
                Serie {next.setNumber} de {next.totalSets}
              </Text>
            </View>
          ) : (
            <Text weight="semibold" style={{ textAlign: 'center' }}>
              Entreno listo para cerrar
            </Text>
          )}
        </View>
      </ScrollView>

      <PosterButton title={nextLabel} onPress={onConfirm} />

      <RestPuzzle
        visible={puzzleOpen}
        onClose={() => setPuzzleOpen(false)}
        restElapsed={elapsed}
        restCountdown={countdown}
        returnFocusTarget={puzzleTrigger}
      />
    </>
  );
}

/** Tiempo de descanso: opcional, y durante el descanso solo cambia esta sesión. */
function RestTimerControls({
  restTimer,
  ownRest,
  finished,
  onOpened,
  onChangeTimer,
  onAdjust,
}: {
  restTimer: number | undefined;
  ownRest: number | undefined;
  /** Con el tiempo cumplido ya no hay nada que quitar. */
  finished: boolean;
  /** Avisa del borde inferior de los tiempos al desplegarlos. */
  onOpened: (bottom: number) => void;
  onChangeTimer: (seconds: number | undefined) => void;
  onAdjust: (delta: number) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View
      style={{ alignSelf: 'stretch', gap: spacing.md, marginTop: spacing.md }}
      onLayout={({ nativeEvent: { layout } }) => {
        if (open) onOpened(layout.y + layout.height);
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm }}>
        {restTimer !== undefined ? (
          <Chip
            label={`−${REST_STEP} s`}
            accessibilityLabel={`Quitar ${REST_STEP} segundos`}
            disabled={finished}
            onPress={() => onAdjust(-REST_STEP)}
          />
        ) : null}
        <Chip
          icon="clock"
          label={restTimer === undefined ? 'Poner tiempo' : formatRest(restTimer)}
          accessibilityLabel={
            restTimer === undefined
              ? 'Poner tiempo de descanso'
              : `Descanso de ${spokenRest(restTimer)}. Cambiar`
          }
          accessibilityHint="Solo cambia este entreno"
          expanded={open}
          onPress={() => setOpen((value) => !value)}
        />
        {restTimer !== undefined ? (
          <Chip
            label={`+${REST_STEP} s`}
            accessibilityLabel={`Agregar ${REST_STEP} segundos`}
            onPress={() => onAdjust(REST_STEP)}
          />
        ) : null}
      </View>
      {open ? (
        <RestTimerPicker
          value={ownRest}
          canSetStandard={false}
          onChange={(seconds) => {
            onChangeTimer(seconds);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

// ---- Summary screen ----

function Summary({
  workout,
  profile,
  playMascot,
  pointsBefore,
  pointsStatus,
  weeklyBefore,
  onClose,
  onPublish,
}: {
  workout: Workout;
  profile: ReturnType<typeof useAppStore.getState>['profile'];
  /** Espera a que se cierren los logros para que GMO no actúe detrás del modal. */
  playMascot: boolean;
  pointsBefore: number;
  pointsStatus: PointsStatus;
  weeklyBefore: WeeklyTrainingProgress | null;
  onClose: () => void;
  /** `null` si ya está publicado o no hay cuenta. */
  onPublish: (() => void) | null;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const streakWeeks = useAppStore((s) => s.streakWeeks);
  const daysThisWeek = useAppStore((s) => s.daysThisWeek);
  const gains = gmoGainsForStreak(streakWeeks);
  // Sigue al rango confirmado: tras subir, `rankup` ya estrena el accesorio nuevo.
  const accessories = useGmoAccessories();
  const [lineSeed] = useState(() => useWorkoutsStore.getState().history.length);
  const textOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      textOpacity.stopAnimation();
      textOpacity.setValue(1);
      return;
    }
    const anim = Animated.timing(textOpacity, {
      toValue: 1,
      duration: motionDuration.base,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [reduceMotion, textOpacity]);

  const totalSets = workout.exercises.reduce(
    (a, e) => a + e.sets.filter((s) => s.isCompleted && !s.isWarmup).length,
    0,
  );

  const unit = profile?.unit ?? 'kg';
  const pointsNow = useAppStore((s) => s.profile?.rankPoints ?? 0);
  // Si los puntos llegan después del plazo, GMO ya no cambia de escena.
  const [pointsExpired, setPointsExpired] = useState(false);
  if (pointsStatus === 'unconfirmed' && !pointsExpired) setPointsExpired(true);

  const hero = summaryHero({
    promoted:
      !pointsExpired &&
      pointsStatus === 'settled' &&
      rankChange(pointsBefore, pointsNow).promoted,
    gainsUp: weeklyBefore !== null && gmoGainsForStreak(weeklyBefore.streakWeeks) < gains,
    goalMet:
      weeklyBefore !== null &&
      weeklyBefore.daysThisWeek < weeklyBefore.weeklyGoalDays &&
      daysThisWeek >= weeklyBefore.weeklyGoalDays,
  });
  const phrase = gmoLine(hero.line, lineSeed);

  const duration = formatDuration(workout.durationSeconds ?? 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing['2xl'],
          paddingBottom: insets.bottom + spacing['3xl'],
          paddingHorizontal: spacing.lg,
        }}
      >
        {/* ---- Hero header ---- */}
        <View style={{ alignItems: 'center', marginBottom: spacing['2xl'] }}>
          <View accessible accessibilityRole="text" accessibilityLabel={`GMO dice: ${phrase}`}>
            {/* La clave reinicia la pose al cambiar de escena. */}
            <GmoCharacter
              key={hero.scene}
              scene={hero.scene}
              gains={gains}
              accessories={accessories}
              size={168}
              // Espera a que el servidor confirme los puntos: si hay subida de rango,
              // GMO entra directo con `rankup` en vez de encadenar dos escenas.
              play={playMascot && pointsStatus !== 'pending'}
            />
            <Text
              weight="semibold"
              tone="secondary"
              style={{ textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.xl }}
            >
              {phrase}
            </Text>
          </View>

          <Animated.View style={{ opacity: textOpacity, alignItems: 'center' }}>
            <Text
              variant="title"
              weight="black"
              style={{
                textAlign: 'center',
              }}
            >
              Entreno guardado
            </Text>
            <Text variant="heading" tone="muted" numeric style={{ marginTop: spacing.sm }}>
              {duration}
            </Text>
            <Text variant="caption" tone="muted" style={{ marginTop: spacing.xs }}>
              tiempo total
            </Text>
          </Animated.View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.xl,
            paddingVertical: spacing.xl,
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: colors.border,
            marginBottom: spacing.lg,
          }}
        >
            <View style={{ flex: 1, minWidth: 80 }}>
              <WorkoutMetric label="Series" value={totalSets} compact />
            </View>
            <View style={{ flex: 1, minWidth: 80 }}>
              <WorkoutMetric label="Reps" value={workout.totalReps} compact />
            </View>
            {workout.avgRestSeconds !== undefined && (
              <View style={{ flex: 1, minWidth: 80 }}>
                <WorkoutMetric
                  label="Descanso medio"
                  value={Math.round(workout.avgRestSeconds)}
                  unit="s"
                  compact
                />
              </View>
            )}
        </View>

        <PointsSummary
          pointsBefore={pointsBefore}
          pointsNow={pointsNow}
          status={pointsStatus}
          ceremonyReady={playMascot}
        />

        {/* ---- Per-exercise detail ---- */}
        {workout.exercises.map((ex) => {
          const completedSets = ex.sets.filter((s) => s.isCompleted && !s.isWarmup);

          return (
            <View
              key={ex.id}
              style={{
                paddingVertical: spacing.md,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
                <Text weight="bold" style={{ flex: 1 }} numberOfLines={1}>
                  {ex.exerciseName}
                </Text>
                <Text variant="caption" tone="muted" numeric>
                  {completedSets.length} {completedSets.length === 1 ? 'serie' : 'series'}
                </Text>
              </View>

              {/* Sets list */}
              <View style={{ gap: 4 }}>
                {completedSets.map((s, j) => (
                  <Text key={j} variant="caption" tone="secondary" numeric>
                    {j + 1}. {s.reps} reps · {formatWeight(s.weightKg, unit)}
                  </Text>
                ))}
              </View>
            </View>
          );
        })}

        {/* ---- Actions ---- */}
        <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
          <Button title="Listo" size="lg" fullWidth onPress={onClose} />
          {onPublish && (
            <Button title="Publicar entreno" variant="secondary" size="lg" fullWidth onPress={onPublish} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
