import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, View, Pressable, Alert, Dimensions, ScrollView, type ScrollViewInstance, Keyboard, KeyboardAvoidingView, Platform, InputAccessoryView, Modal, FlatList, type HostInstance } from 'react-native';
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
import { useWorkoutsStore, Workout, WorkoutExercise } from '@/store/workouts';
import { useAppStore, LOCAL_USER_ID } from '@/store/app';
import { useAchievementsStore, type UnlockedAchievement } from '@/store/achievements';
import { AchievementUnlockModal } from '@/components/achievements/AchievementUnlockModal';
import { exerciseById, EXERCISES, MUSCLE_FILTER_GROUPS, MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '@/data/exercises';
import { ExerciseMuscleFigure, ExerciseThumb } from '@/components/ExerciseThumb';
import { formatDuration, toDisplay, fromDisplay, formatWeight } from '@/lib/units';
import { Icon } from '@/components/Icon';
import { useQueryClient } from '@tanstack/react-query';
import { workoutHistoryKeys } from '@/lib/queries/workouts';
import { saveWorkout } from '@/lib/repos/workouts';
import { refreshRankPoints } from '@/lib/workoutSync';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  detectSetPR,
  getCarriedWeightForSet,
  getPreviousSetValue,
  type PreviousSetValue,
} from '@/lib/workoutCompare';
import { WorkoutHeader } from '@/components/workout/WorkoutHeader';
import { SetProgressPills } from '@/components/workout/SetProgressPills';
import { ExerciseDemo } from '@/components/workout/ExerciseDemo';
import { exerciseFrames } from '@/data/exerciseImages';
import { RestRing } from '@/components/workout/RestRing';
import { RestTimerPicker } from '@/components/workout/RestTimerPicker';
import { Chip } from '@/components/ui/Chip';
import { cancelRestEnd, scheduleRestEnd } from '@/lib/restNotification';
import { adjustRest, formatRest, resolveRest, REST_STEP, spokenRest } from '@/lib/restTimer';
import { useRestPreference } from '@/store/restPreference';
import { RestPuzzle } from '@/components/workout/RestPuzzle';
import {
  BigStepperInput,
  type BigStepperInputHandle,
} from '@/components/workout/BigStepperInput';
import { LivePrBanner } from '@/components/workout/LivePrBanner';
import {
  validateSetForCompletion,
  validateWorkoutForFinish,
} from '@/lib/workoutValidation';
import { PlateCalculatorModal } from '@/components/workout/PlateCalculatorModal';
import { GmoCharacter } from '@/components/GmoCharacter';
import { useGmoAccessories } from '@/components/useGmoAccessories';
import { gmoGainsForStreak, gmoLine, summaryHero } from '@/lib/gmoScenes';
import { rankChange } from '@/lib/rankProgress';
import { weeklyTrainingProgress, type WeeklyTrainingProgress } from '@/lib/weeklyStreak';
import { runHapticSafely } from '@/lib/haptics';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { RestMascotCoach } from '@/components/workout/RestMascotCoach';
import { SaveWorkoutForm } from '@/components/workout/SaveWorkoutForm';
import { WorkoutExerciseList } from '@/components/workout/WorkoutExerciseList';
import {
  exerciseStatus,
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
type Phase = 'warmup' | 'set' | 'log' | 'rest' | 'save' | 'summary';

interface LivePrState {
  setId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
}

function formatClock(s: number) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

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
  phase: Extract<Phase, 'set' | 'log' | 'rest'>;
} {
  // Snapshots creados antes de la validación inmediata pueden contener una
  // serie marcada completa con datos inválidos. Se abre el editor primero para
  // que el usuario pueda repararla y terminar la sesión sin quedar bloqueado.
  for (let exerciseIndex = 0; exerciseIndex < active.exercises.length; exerciseIndex += 1) {
    const invalidCompletedSetIndex = active.exercises[exerciseIndex].sets.findIndex(
      (set) => set.isCompleted && validateSetForCompletion(set).length > 0,
    );
    if (invalidCompletedSetIndex >= 0) {
      return { exIdx: exerciseIndex, setIdx: invalidCompletedSetIndex, phase: 'log' };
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

  const pending = resumePending(active);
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
  // Día seleccionado para HOY: arranca en el día sugerido, pero el usuario
  // puede cambiarlo durante el calentamiento (solo afecta esta sesión).
  const [selectedDayId, setSelectedDayId] = useState<string | undefined>(
    dayId ?? active?.routineDayId,
  );
  const day = routine?.days.find((d) => d.id === selectedDayId) ?? routine?.days[0];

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

  const initialResumePosition = active ? getResumePosition(active) : null;
  const [phase, setPhase] = useState<Phase>(initialResumePosition?.phase ?? 'warmup');
  const [swapOpen, setSwapOpen] = useState(false);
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
  const [adjusted, setAdjusted] = useState<{ startedAt: number; seconds: number } | null>(null);
  const [setStartedAt, setSetStartedAt] = useState<number | null>(null);
  const [setTimerElapsed, setSetTimerElapsed] = useState(0);
  const [warmupStartedAt, setWarmupStartedAt] = useState<number | null>(null);
  const [warmupElapsed, setWarmupElapsed] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [livePr, setLivePr] = useState<LivePrState | null>(null);
  const restoredWorkoutId = useRef<string | null>(null);
  const autofillWorkoutId = useRef<string | null>(null);
  const enteredSetIds = useRef(new Set<string>());
  const editedSetIds = useRef(new Set<string>());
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

  // Autofill solo en la primera entrada a una serie creada en esta pantalla.
  // Un workout ya persistido nunca es elegible: no existe metadata suficiente
  // para distinguir defaults de valores editados antes de cerrar la app.
  useEffect(() => {
    if (phase !== 'set' || !active || active.id !== autofillWorkoutId.current) return;

    const exercise = active.exercises[exIdx];
    const set = exercise?.sets[setIdx];
    if (!exercise || !set) return;

    const entryId = `${active.id}:${set.id}`;
    if (enteredSetIds.current.has(entryId)) return;
    enteredSetIds.current.add(entryId);

    if (set.isCompleted || set.isWarmup || editedSetIds.current.has(entryId)) return;

    const workingSetIndex = exercise.sets
      .slice(0, setIdx)
      .filter((candidate) => !candidate.isWarmup).length;
    const previous = getPreviousSetValue(
      history,
      active,
      exercise.exerciseId,
      workingSetIndex,
    );
    const carriedWeightKg = getCarriedWeightForSet(
      exercise,
      set.id,
      new Set(
        [...editedSetIds.current]
          .filter((id) => id.startsWith(`${active.id}:`))
          .map((id) => id.slice(active.id.length + 1)),
      ),
    );
    if (!previous && carriedWeightKg === null) return;

    const nextReps = previous?.reps ?? set.reps;
    const nextWeightKg = carriedWeightKg ?? previous?.weightKg ?? set.weightKg;
    if (set.reps !== nextReps || set.weightKg !== nextWeightKg) {
      updateSetById(exercise.id, set.id, {
        reps: nextReps,
        weightKg: nextWeightKg,
      });
    }
  }, [active, exIdx, history, phase, setIdx, updateSetById]);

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
  const restingName = active?.exercises[exIdx]?.exerciseName;

  const hasNext = active ? nextPosition(active, exIdx, setIdx) !== null : false;

  // Aviso con el teléfono bloqueado; se retira al seguir, al salir o al cambiar el tiempo.
  // Tras la última serie no hay nada a lo que volver.
  useEffect(() => {
    if (phase !== 'rest' || restStartedAt === null || countdown === undefined || !hasNext) return;
    void scheduleRestEnd(restStartedAt + countdown * 1000, `Acabó tu descanso de ${restingName}.`);
    return () => void cancelRestEnd();
  }, [countdown, hasNext, phase, restStartedAt, restingName]);

  // Al cruzar el cero con la app abierta, aunque el reloj se salte ese segundo. Si se
  // vuelve mucho después, no se celebra tarde.
  const restOver = phase === 'rest' && countdown !== undefined ? restElapsed - countdown : null;
  const previousOver = useRef<number | null>(null);
  useEffect(() => {
    const before = previousOver.current;
    previousOver.current = restOver;
    if (before === null || restOver === null || before >= 0 || restOver < 0 || restOver > 3) return;
    void runHapticSafely(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    );
    AccessibilityInfo.announceForAccessibility('Descanso listo');
  }, [restOver]);

  // Per-set duration ticker. Depende de la serie, no del entreno entero: saltar o
  // recuperar otro ejercicio no debe reiniciar el reloj.
  const openSet = phase === 'set' ? active?.exercises[exIdx]?.sets[setIdx] : undefined;
  const timedSetId = openSet && !openSet.isCompleted ? openSet.id : null;
  useEffect(() => {
    if (phase !== 'set') return;
    if (timedSetId === null) {
      setSetStartedAt(null);
      return;
    }
    const now = Date.now();
    setSetStartedAt(now);
    setSetTimerElapsed(0);
    const t = setInterval(() => {
      setSetTimerElapsed(Math.floor((Date.now() - now) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, [phase, timedSetId]);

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
  const next = active ? nextPosition(active, exIdx, setIdx) : null;
  const workingSetIndex = currentEx
    ? currentEx.sets
        .slice(0, setIdx)
        .filter((candidate) => !candidate.isWarmup).length
    : -1;
  const previousSet =
    active && currentEx && currentSet && !currentSet.isWarmup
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

  if ((phase === 'set' || phase === 'rest' || phase === 'log') && !active) {
    return (
      <Screen>
        <Text>Cargando workout...</Text>
      </Screen>
    );
  }

  // ---- handlers ----

  const handleWarmupDone = () => {
    if (active) {
      const position = getResumePosition(active);
      setExIdx(position.exIdx);
      setSetIdx(position.setIdx);
      setPhase(position.phase);
      const storedStartedAt =
        position.phase === 'rest'
          ? parseRestStartedAt(
              active.exercises[position.exIdx]?.sets[position.setIdx]?.restStartedAt,
            )
          : null;
      setRestStartedAt(storedStartedAt);
      setRestElapsed(
        storedStartedAt !== null
          ? Math.max(0, Math.floor((Date.now() - storedStartedAt) / 1000))
          : 0,
      );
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
          sets: Array.from({ length: e.targetSets }, () => ({
            id: Math.random().toString(36).slice(2),
            reps: e.targetRepsMin,
            weightKg: isBodyweight ? 0 : 20,
            isCompleted: false,
          })),
        };
      }),
    });
    const started = useWorkoutsStore.getState().active;
    if (started) {
      autofillWorkoutId.current = started.id;
      enteredSetIds.current.clear();
      editedSetIds.current.clear();
    }
    setPhase('set');
  };

  const handleSetDone = () => {
    // Capture duration; transition to log to review reps+weight
    if (setStartedAt && currentEx && currentSet) {
      const secs = Math.max(0, Math.round((Date.now() - setStartedAt) / 1000));
      updateSetById(currentEx.id, currentSet.id, { durationSeconds: secs });
    }
    setPhase('log');
  };

  const handleLogSave = () => {
    const latestExercise = useWorkoutsStore.getState().active?.exercises[exIdx];
    const latestSet = latestExercise?.sets[setIdx];
    if (!latestExercise || !latestSet) return;
    const wasCompleted = latestSet.isCompleted;
    const hasInvalidDuration =
      latestSet.durationSeconds !== undefined &&
      (!Number.isFinite(latestSet.durationSeconds) || latestSet.durationSeconds < 0);
    const setToValidate = hasInvalidDuration
      ? { ...latestSet, durationSeconds: undefined }
      : latestSet;
    if (hasInvalidDuration) {
      // `durationSeconds` no es editable en Log. Los snapshots antiguos que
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
      const position = getResumePosition(repairedWorkout);
      setExIdx(position.exIdx);
      setSetIdx(position.setIdx);
      setPhase(position.phase);
      const storedStartedAt =
        position.phase === 'rest'
          ? parseRestStartedAt(
              repairedWorkout.exercises[position.exIdx]?.sets[position.setIdx]?.restStartedAt,
            )
          : null;
      setRestStartedAt(storedStartedAt);
      setRestElapsed(
        storedStartedAt !== null
          ? Math.max(0, Math.floor((Date.now() - storedStartedAt) / 1000))
          : 0,
      );
      return;
    }

    const latestWorkout = useWorkoutsStore.getState().active;
    if (!latestWorkout) return;
    const isLivePr = detectSetPR(history, latestWorkout, exIdx, setIdx);
    if (isLivePr) {
      setLivePr({
        setId: latestSet.id,
        exerciseName: latestExercise.exerciseName,
        weightKg: latestSet.weightKg,
        reps: latestSet.reps,
      });
    } else {
      setLivePr(null);
      void runHapticSafely(() =>
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      );
    }
    const startedAt = Date.now();
    const protectedSetIds = [...editedSetIds.current]
      .filter((id) => id.startsWith(`${latestWorkout.id}:`))
      .map((id) => id.slice(latestWorkout.id.length + 1));
    const didComplete = completeSetAndCarryWeightById(
      latestExercise.id,
      latestSet.id,
      new Date(startedAt).toISOString(),
      protectedSetIds,
    );
    if (!didComplete) return;
    setRestStartedAt(startedAt);
    setRestElapsed(0);
    setPhase('rest');
  };

  // Cambia el ejercicio actual SOLO para esta sesión (máquina ocupada, etc.).
  // La rutina guardada no se modifica.
  const handleSwapSelect = (newExerciseId: string) => {
    setSwapOpen(false);
    setLivePr(null);
    const newIdx = swapExercise(exIdx, newExerciseId);
    setExIdx(newIdx);
    setSetIdx(0);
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
            'Es el único ejercicio que queda. Recupera otro en la lista o sal con la ✕.',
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
      if (repairPosition.phase === 'log') {
        setExIdx(repairPosition.exIdx);
        setSetIdx(repairPosition.setIdx);
        setPhase('log');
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
    if (!validation.canFinish) {
      const repairPosition = getResumePosition(current);
      if (repairPosition.phase === 'log') {
        setExIdx(repairPosition.exIdx);
        setSetIdx(repairPosition.setIdx);
        setPhase('log');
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
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sí, terminar', onPress: finalize },
      ],
    );
  };

  const handleRestConfirm = () => {
    if (next) goTo(next);
    else requestFinish();
  };

  const handleCancel = () => {
    if (phase === 'warmup') {
      router.back();
      return;
    }
    // Tres acciones como máximo: es el límite de Alert en Android.
    Alert.alert(
      'Salir del entrenamiento',
      'Puedes salir y continuar luego: tus series quedan guardadas. Descartar borra toda la sesión.',
      [
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            cancelWorkout();
            router.back();
          },
        },
        { text: 'Seguir aquí', style: 'cancel' },
        { text: 'Continuar luego', onPress: () => router.back() },
      ],
    );
  };

  // Next button label for rest screen
  const nextLabel = !next
    ? 'Finalizar'
    : next.exIdx === exIdx
      ? 'Siguiente serie'
      : 'Siguiente ejercicio';

  // ---- header context text ----
  let headerContext = routine?.name ?? active?.routineName ?? 'Entrenamiento';
  if (phase === 'set' || phase === 'log') {
    // El nombre ya va en grande en el cartel.
    headerContext = `Ejercicio ${exerciseNumber} de ${totalEx}`;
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
          onClose={() => router.replace('/(tabs)')}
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
      {/* Header: close + contexto + chip de tiempo + barra de progreso global */}
      <View style={{ paddingTop: insets.top + spacing.md, paddingBottom: spacing.sm }}>
        <WorkoutHeader
          context={headerContext}
          elapsedLabel={active && phase !== 'summary' ? formatDuration(elapsed) : null}
          segments={segments}
          onOpenList={active && (phase === 'set' || phase === 'rest') ? () => setListOpen(true) : null}
          onClose={handleCancel}
          onFinish={active && phase !== 'warmup' ? requestFinish : null}
        />
      </View>

      <View style={{ height: 1, backgroundColor: colors.border }} />

      {/* Phase content — centred, fills remaining space */}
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
            days={routine.days}
            selectedDayId={day.id}
            onSelectDay={setSelectedDayId}
            onDone={handleWarmupDone}
          />
        )}

        {phase === 'set' && currentEx && currentSet && (
          <SetPhase
            exerciseId={currentEx.exerciseId}
            exerciseName={currentEx.exerciseName}
            subtitle={muscleLabel(currentEx.muscleGroup)}
            setNumber={setIdx + 1}
            totalSets={currentEx.sets.length}
            completedCount={currentEx.sets.filter((s) => s.isCompleted).length}
            elapsed={setTimerElapsed}
            previousSet={previousSet}
            unit={profile.unit}
            onDone={handleSetDone}
            onSwap={() => setSwapOpen(true)}
            onSkip={() => toggleSkip(exIdx)}
            onOpenDetails={() =>
              router.push(`/exercise/${currentEx.exerciseId}` as Href)
            }
          />
        )}

        {phase === 'log' && currentEx && currentSet && (
          <LogPhase
            set={currentSet}
            unit={profile.unit}
            exerciseId={currentEx.exerciseId}
            exerciseName={currentEx.exerciseName}
            setNumber={setIdx + 1}
            totalSets={currentEx.sets.length}
            previousSet={previousSet}
            onWeightChange={(v) => {
              editedSetIds.current.add(`${active.id}:${currentSet.id}`);
              updateSetById(currentEx.id, currentSet.id, {
                weightKg: fromDisplay(v, profile.unit),
              });
            }}
            onPlateWeightApply={(weightKg) => {
              editedSetIds.current.add(`${active.id}:${currentSet.id}`);
              updateSetById(currentEx.id, currentSet.id, { weightKg });
            }}
            onRepsChange={(v) => {
              editedSetIds.current.add(`${active.id}:${currentSet.id}`);
              updateSetById(currentEx.id, currentSet.id, { reps: v });
            }}
            onSave={handleLogSave}
          />
        )}

        {phase === 'rest' && active && currentEx && currentSet && (
          <RestPhase
            elapsed={restElapsed}
            countdown={countdown}
            restTimer={restTimer}
            ownRest={ownRest}
            onChangeTimer={(seconds) => {
              if (!currentEx) return;
              setAdjusted(null);
              setRestTimer(currentEx.id, seconds);
            }}
            onAdjust={(delta) => {
              if (countdown === undefined || restStartedAt === null) return;
              setAdjusted({
                startedAt: restStartedAt,
                seconds: adjustRest(countdown, delta, restElapsed),
              });
            }}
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
            livePr={livePr}
            unit={profile.unit}
            onDismissLivePr={() => setLivePr(null)}
            onConfirm={handleRestConfirm}
          />
        )}
      </Animated.View>

      <WorkoutExerciseList
        visible={listOpen}
        exercises={active?.exercises ?? []}
        currentIndex={exIdx}
        onClose={() => setListOpen(false)}
        onGo={goToExercise}
        onToggleSkip={toggleSkip}
      />

      {/* Cambio de ejercicio solo para esta sesión */}
      <SwapExerciseModal
        visible={swapOpen}
        currentExerciseId={currentEx?.exerciseId ?? ''}
        usedExerciseIds={usedExerciseIds}
        onClose={() => setSwapOpen(false)}
        onSelect={handleSwapSelect}
      />
    </View>
  );
}

// ---- Phase components ----

// Chip de día con "pop" elástico al quedar seleccionado.
function DayChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (active) {
      if (reduceMotion) {
        scale.stopAnimation();
        scale.setValue(1);
        return;
      }
      scale.setValue(0.9);
      const animation = Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 200,
        useNativeDriver: true,
      });
      animation.start();
      return () => animation.stop();
    }
  }, [active, reduceMotion, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        style={{
          paddingVertical: 10,
          paddingHorizontal: 18,
          borderRadius: radius.sm,
          backgroundColor: active ? colors.action.DEFAULT : colors.bg.elevated,
          borderWidth: 1,
          borderColor: active ? colors.action.DEFAULT : colors.border,
        }}
      >
        <Text weight="bold" tone={active ? 'ink' : 'secondary'}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function WarmupPhase({
  elapsed,
  days,
  selectedDayId,
  onSelectDay,
  onDone,
}: {
  elapsed: number;
  days: RoutineDay[];
  selectedDayId: string;
  onSelectDay: (id: string) => void;
  onDone: () => void;
}) {
  const selDay = days.find((d) => d.id === selectedDayId) ?? days[0];
  const isEmptyDay = !selDay?.exercises.length;
  const reduceMotion = useReduceMotion();

  // El preview de ejercicios entra con fade + slide cada vez que cambia el día.
  const previewOpacity = useRef(new Animated.Value(1)).current;
  const previewY = useRef(new Animated.Value(0)).current;
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (reduceMotion) {
      previewOpacity.stopAnimation();
      previewY.stopAnimation();
      previewOpacity.setValue(1);
      previewY.setValue(0);
      return;
    }
    previewOpacity.setValue(0);
    previewY.setValue(14);
    const animation = Animated.parallel([
      Animated.timing(previewOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(previewY, { toValue: 0, friction: 6, tension: 140, useNativeDriver: true }),
    ]);
    animation.start();
    void runHapticSafely(() => Haptics.selectionAsync());
    return () => animation.stop();
  }, [previewOpacity, previewY, reduceMotion, selectedDayId]);

  const previewExercises = selDay?.exercises.slice(0, 4) ?? [];
  const extraCount = Math.max(0, (selDay?.exercises.length ?? 0) - previewExercises.length);

  return (
    <>
      {/* Selector de día — por si hoy toca improvisar */}
      <View>
        <Text
          variant="caption"
          weight="semibold"
          tone="muted"
          style={{
            marginBottom: spacing.md,
          }}
        >
          Hoy
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {days.map((d) => (
              <DayChip
                key={d.id}
                label={d.name}
                active={d.id === selectedDayId}
                onPress={() => onSelectDay(d.id)}
              />
            ))}
          </View>
        </ScrollView>
        {days.length > 1 && (
          <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
            ¿Cambio de planes? Elige otro día solo por hoy: tu rutina no se modifica.
          </Text>
        )}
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
            {formatClock(elapsed)}
          </Text>

          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.lg }} />

          {/* Preview animado de lo que toca hoy */}
          <Animated.View
            style={{
              opacity: previewOpacity,
              transform: [{ translateY: previewY }],
              gap: spacing.sm,
            }}
          >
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
          </Animated.View>
        </View>
      </View>

      {isEmptyDay ? (
        <Text
          variant="caption"
          tone="secondary"
          style={{ textAlign: 'center', marginBottom: spacing.md }}
        >
          Este día no tiene ejercicios. Elige otro o agrégalos en tu rutina.
        </Text>
      ) : null}
      <PosterButton title="Empezar" disabled={isEmptyDay} onPress={onDone} />
    </>
  );
}

function SetPhase({
  exerciseId,
  exerciseName,
  subtitle,
  setNumber,
  totalSets,
  completedCount,
  elapsed,
  previousSet,
  unit,
  onDone,
  onSwap,
  onSkip,
  onOpenDetails,
}: {
  exerciseId: string;
  exerciseName: string;
  subtitle?: string;
  setNumber: number;
  totalSets: number;
  completedCount: number;
  elapsed: number;
  previousSet: PreviousSetValue | null;
  unit: 'kg' | 'lb';
  onDone: () => void;
  onSwap: () => void;
  onSkip: () => void;
  onOpenDetails: () => void;
}) {
  const frames = exerciseFrames(exerciseId);

  return (
    <>
      {/* Cartel: el ejercicio que toca, a sangre y con el dibujo en grande. */}
      <PressableScale
        onPress={onOpenDetails}
        accessibilityRole="button"
        accessibilityLabel={`${exerciseName}. Serie ${setNumber} de ${totalSets}. Abrir información e historial`}
        accessibilityHint="Muestra instrucciones, sesiones y récords del ejercicio"
        haptic={false}
        pressScale={0.99}
        style={{
          flex: 1,
          minHeight: 0,
          marginHorizontal: -spacing.lg,
          marginTop: -spacing.xl,
          padding: spacing.lg,
          backgroundColor: colors.bg.card,
        }}
      >
        <Text weight="bold" tone="secondary">
          Serie {setNumber} de {totalSets}
          {subtitle ? ` · ${subtitle}` : ''}
        </Text>
        <Text
          variant="title"
          weight="black"
          numberOfLines={3}
          maxFontSizeMultiplier={1.2}
          style={{
            marginTop: spacing.xs,
            fontSize: exerciseName.length > 22 ? 22 : 28,
            lineHeight: exerciseName.length > 22 ? 28 : 34,
          }}
        >
          {exerciseName}
        </Text>
        <View style={{ flex: 1, minHeight: 0, marginVertical: spacing.md }}>
          {frames ? (
            <ExerciseDemo key={exerciseId} frames={frames} name={exerciseName} />
          ) : (
            <ExerciseMuscleFigure key={exerciseId} exerciseId={exerciseId} />
          )}
        </View>
        <LastTime value={previousSet} unit={unit} />
      </PressableScale>

      <View style={{ gap: spacing.md, paddingTop: spacing.lg }}>
        <SetProgressPills total={totalSets} current={setNumber - 1} completedCount={completedCount} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View accessible accessibilityLabel={`Tiempo de la serie: ${formatClock(elapsed)}`}>
            <Text variant="metric" numeric maxFontSizeMultiplier={1.3}>
              {formatClock(elapsed)}
            </Text>
          </View>
          {/* Solo por hoy: cambiarlo por otro o saltarlo. */}
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              columnGap: spacing.lg,
              marginLeft: spacing.md,
            }}
          >
          <PressableScale
            onPress={onSwap}
            accessibilityRole="button"
            accessibilityLabel="Cambiar ejercicio"
            accessibilityHint="Elige otro ejercicio solo para esta sesión"
            hitSlop={8}
            haptic={false}
            pressScale={0.97}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44 }}
          >
            <Icon name="swap" size={16} color={colors.text.secondary} />
            <Text weight="semibold" tone="secondary">
              Cambiar
            </Text>
          </PressableScale>
          <PressableScale
            onPress={onSkip}
            accessibilityRole="button"
            accessibilityLabel={`Saltar ${exerciseName}`}
            accessibilityHint="Lo deja fuera solo hoy; tu rutina no cambia"
            hitSlop={8}
            haptic={false}
            pressScale={0.97}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text weight="semibold" tone="secondary">
              {SCREEN_WIDTH >= 360 ? 'Saltar ejercicio' : 'Saltar'}
            </Text>
          </PressableScale>
          </View>
        </View>
        <PosterButton
          title="Serie hecha"
          accessibilityHint="Pasa a anotar el peso y las repeticiones"
          onPress={onDone}
        />
      </View>
    </>
  );
}

/** Lo que hiciste la última vez en esta misma serie, en una sola línea. */
function LastTime({
  value,
  unit,
}: {
  value: PreviousSetValue | null;
  unit: 'kg' | 'lb';
}) {
  return (
    <Text
      weight="semibold"
      tone="secondary"
      numeric
    >
      {value
        ? `${value.usedFallback ? 'Tu última serie' : 'La última vez'}: ${formatWeight(value.weightKg, unit)} × ${value.reps}`
        : 'Primera vez con esta serie'}
    </Text>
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

const LOG_ACCESSORY_ID = 'log-keyboard-accessory';
const LOG_ART_SIZE = Math.round(Math.max(88, Math.min(128, SCREEN_HEIGHT * 0.15)));

function LogPhase({
  set,
  unit,
  exerciseId,
  exerciseName,
  setNumber,
  totalSets,
  previousSet,
  onWeightChange,
  onPlateWeightApply,
  onRepsChange,
  onSave,
}: {
  set: { reps: number; weightKg: number };
  unit: 'kg' | 'lb';
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  totalSets: number;
  previousSet: PreviousSetValue | null;
  onWeightChange: (v: number) => void;
  onPlateWeightApply: (weightKg: number) => void;
  onRepsChange: (v: number) => void;
  onSave: () => void;
}) {
  const displayWeight = toDisplay(set.weightKg, unit);
  const [plateCalculatorOpen, setPlateCalculatorOpen] = useState(false);
  const weightInputRef = useRef<BigStepperInputHandle>(null);
  const repsInputRef = useRef<BigStepperInputHandle>(null);
  const frames = exerciseFrames(exerciseId);
  const supportsPlateCalculator =
    exerciseById(exerciseId)?.equipment === 'barbell';
  const saveLatestDrafts = () => {
    const weightValid = weightInputRef.current?.commit() ?? false;
    const repsValid = repsInputRef.current?.commit() ?? false;
    if (!weightValid || !repsValid) return;
    Keyboard.dismiss();
    onSave();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* iOS: toolbar with "Listo" above decimal-pad */}
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID={LOG_ACCESSORY_ID}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              backgroundColor: colors.bg.elevated,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.sm,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar teclado"
              onPress={Keyboard.dismiss}
              hitSlop={8}
            >
              <Text variant="subheading" tone="brand">
                Listo
              </Text>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}

      {/* El ejercicio sigue a la vista mientras se anota la serie. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: -spacing.sm }}>
        <View style={{ width: LOG_ART_SIZE, height: LOG_ART_SIZE }}>
          {frames ? (
            <ExerciseDemo key={exerciseId} frames={frames} name={exerciseName} />
          ) : (
            <ExerciseThumb exerciseId={exerciseId} size={LOG_ART_SIZE} />
          )}
        </View>
        <View style={{ flex: 1, gap: spacing.xs, minWidth: 0 }}>
          <Text variant="caption" weight="bold" tone="secondary" maxFontSizeMultiplier={1.4} numeric>
            Serie {setNumber} de {totalSets}
          </Text>
          <Text
            variant="headline"
            weight="black"
            numberOfLines={3}
            maxFontSizeMultiplier={1.2}
            style={{ fontSize: 17, lineHeight: 22 }}
          >
            {exerciseName}
          </Text>
          <LastTime value={previousSet} unit={unit} />
        </View>
      </View>

      {/* Steppers gigantes de peso y reps */}
      <ScrollView
        style={{ flex: 1, marginHorizontal: -spacing.lg, marginTop: spacing.md }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
      >
        <BigStepperInput
          ref={weightInputRef}
          label={unit === 'kg' ? 'Kilos' : 'Libras'}
          value={displayWeight}
          step={unit === 'kg' ? 2.5 : 5}
          decimals={unit === 'kg' ? 1 : 0}
          min={0}
          max={toDisplay(1000, unit)}
          onChange={onWeightChange}
          accessoryId={LOG_ACCESSORY_ID}
        />
        <BigStepperInput
          ref={repsInputRef}
          label="Repeticiones"
          tone="cream"
          value={set.reps}
          step={1}
          decimals={0}
          min={1}
          max={999}
          onChange={onRepsChange}
          accessoryId={LOG_ACCESSORY_ID}
        />
        {supportsPlateCalculator ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Abrir calculadora de discos"
            accessibilityHint="Calcula los discos necesarios por cada lado de la barra"
            onPress={() => {
              Keyboard.dismiss();
              setPlateCalculatorOpen(true);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              minHeight: 44,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
            }}
          >
            <View
              style={{
                width: spacing['3xl'],
                height: spacing['3xl'],
                borderRadius: radius.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.bg.elevated,
              }}
            >
              <Icon name="barbell" size={spacing.xl} color={colors.text.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="subheading" weight="bold">
                Discos
              </Text>
              <Text variant="caption" tone="secondary">
                Mira qué cargar por cada lado
              </Text>
            </View>
            <Icon
              name="chevron-right"
              size={spacing.lg}
              color={colors.text.secondary}
            />
          </PressableScale>
        ) : null}
      </ScrollView>

      <PosterButton title="Guardar" onPress={saveLatestDrafts} style={{ marginTop: spacing.md }} />
      <PlateCalculatorModal
        visible={plateCalculatorOpen}
        unit={unit}
        currentWeightKg={set.weightKg}
        onClose={() => setPlateCalculatorOpen(false)}
        onApplyWeightKg={onPlateWeightApply}
      />
    </KeyboardAvoidingView>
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
  livePr: LivePrState | null;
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
    const scene = livePr ? ('record' as const) : ('rest' as const);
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
          finished={countdown !== undefined && elapsed >= countdown}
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
