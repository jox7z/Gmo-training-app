import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { ExerciseSilhouette } from '@/components/ExerciseThumb';
import { MascotState } from '@/components/MascotState';
import { ExerciseDemo } from '@/components/workout/ExerciseDemo';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { TextTabs } from '@/components/ui/TextTabs';
import {
  exerciseById,
  MUSCLE_GROUP_LABELS,
  type Exercise,
} from '@/data/exercises';
import { exerciseFrames } from '@/data/exerciseImages';
import { EXERCISE_STEPS } from '@/data/exerciseSteps';
import {
  buildExerciseDetails,
  exerciseTrendMetric,
  type ExerciseDetails,
  type ExerciseSessionDetail,
  type ExerciseTrendMetric,
} from '@/lib/exerciseDetails';
import { muscleMapFor, muscleNames, muscleRoleLabel } from '@/lib/exerciseThumb';
import { formatWeight } from '@/lib/units';
import { useAppStore, type Unit } from '@/store/app';
import { useWorkoutsStore } from '@/store/workouts';
import { useMainTabsStore } from '@/store/mainTabs';
import { colors, radius, spacing } from '@/theme/tokens';

type ExerciseTab = 'info' | 'history' | 'records';

const DEMO_HEIGHT = 250;

const TABS = [
  { value: 'info', label: 'Cómo se hace' },
  { value: 'history', label: 'Historial' },
  { value: 'records', label: 'Récords' },
] as const satisfies readonly { value: ExerciseTab; label: string }[];

export default function ExerciseDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string | string[]; from?: string }>();
  const exerciseId = Array.isArray(params.id) ? params.id[0] : params.id;
  const exercise = exerciseId ? exerciseById(exerciseId) : undefined;
  const history = useWorkoutsStore((state) => state.history);
  const unit = useAppStore((state) => state.profile?.unit ?? 'kg');
  const [tab, setTab] = useState<ExerciseTab>('info');
  const details = useMemo(
    () => buildExerciseDetails(history, exerciseId ?? ''),
    [exerciseId, history],
  );

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const requestMainTab = useMainTabsStore((state) => state.requestTab);
  // Desde el editor, ir a las rutinas descartaría los cambios sin guardar.
  const chooseRoutine =
    params.from === 'editor'
      ? undefined
      : () => {
          requestMainTab('routines');
          // Si debajo hay un entreno, se minimiza en vez de quedar tapado.
          router.dismissTo('/(tabs)');
        };

  if (!exercise) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <View style={styles.invalidHeader}>
          <IconButton
            name="chevron-left"
            accessibilityLabel="Volver"
            accessibilityHint="Vuelve a la pantalla anterior"
            onPress={goBack}
            variant="surface"
            size="sm"
            haptic={false}
          />
        </View>
        <View style={styles.invalidContent}>
          <Icon name="dumbbell" size={40} color={colors.text.muted} />
          <Text variant="headline" style={styles.centeredText}>
            Ejercicio no encontrado
          </Text>
          <Text tone="secondary" style={styles.centeredText}>
            Este ejercicio ya no está disponible o el enlace no es válido.
          </Text>
          <Button title="Volver al inicio" onPress={() => router.replace('/(tabs)')} />
        </View>
      </SafeAreaView>
    );
  }

  const frames = exerciseFrames(exercise.id);
  const secondary = [...new Set(exercise.secondary)].map((muscle) => MUSCLE_GROUP_LABELS[muscle].toLowerCase());

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <IconButton
          name="close"
          accessibilityLabel="Cerrar"
          accessibilityHint="Vuelve a la pantalla anterior"
          onPress={goBack}
          size="md"
          haptic={false}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + spacing['3xl'] },
        ]}
      >
        <View style={styles.demo}>
          {frames ? (
            <ExerciseDemo key={exercise.id} frames={frames} name={exercise.name} />
          ) : (
            <BothSides exercise={exercise} width={DEMO_HEIGHT / 2} />
          )}
        </View>

        <View>
          <Text variant="heading" weight="bold" accessibilityRole="header" style={styles.name}>
            {exercise.name}
          </Text>
          <Text tone="muted">
            {[MUSCLE_GROUP_LABELS[exercise.muscle], ...secondary].join(' · ')}
          </Text>
        </View>

        <TextTabs<ExerciseTab>
          options={TABS}
          value={tab}
          onValueChange={setTab}
          accessibilityLabel="Secciones del ejercicio"
        />

        {tab === 'info' ? <HowTo exercise={exercise} /> : null}
        {tab === 'history' ? (
          <HistoryTab details={details} unit={unit} onChooseRoutine={chooseRoutine} />
        ) : null}
        {tab === 'records' ? (
          <RecordsTab details={details} unit={unit} onChooseRoutine={chooseRoutine} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Pasos cortos, sin cajas: se leen de un vistazo entre serie y serie. */
function HowTo({ exercise }: { exercise: Exercise }) {
  const router = useRouter();
  const steps = EXERCISE_STEPS[exercise.id] ?? [exercise.instructions];

  return (
    <View style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step} accessible accessibilityLabel={`Paso ${index + 1}. ${step}`} style={styles.step}>
          <Text tone="muted" numeric style={styles.stepNumber}>
            {index + 1}
          </Text>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
      <MuscleFigures exercise={exercise} />
      <Pressable
        onPress={() => router.push('/profile/credits')}
        accessibilityRole="link"
        hitSlop={spacing.md}
        style={styles.creditsLink}
      >
        <Text variant="caption" tone="muted">
          Créditos de los dibujos
        </Text>
      </Pressable>
    </View>
  );
}

/** Los músculos del ejercicio, de frente y de espalda. */
function BothSides({ exercise, width }: { exercise: Exercise; width: number }) {
  const map = muscleMapFor(exercise);
  if (!map) return null;
  return (
    <View style={styles.figures}>
      <ExerciseSilhouette map={map} width={width} view="front" />
      <ExerciseSilhouette map={map} width={width} view="back" />
    </View>
  );
}

/** Qué trabaja, de frente y de espalda; debajo, qué significa cada color. */
function MuscleFigures({ exercise }: { exercise: Exercise }) {
  const { width } = useWindowDimensions();
  const map = muscleMapFor(exercise);
  if (!map) return null;
  const figure = Math.min(120, Math.floor((width - spacing.xl * 3) / 2));

  return (
    <View style={styles.muscles}>
      {/* Sin dibujo, las dos caras ya están arriba: aquí solo qué es cada color. */}
      {exerciseFrames(exercise.id) ? <BothSides exercise={exercise} width={figure} /> : null}
      {(['primary', 'secondary'] as const).map((role) =>
        map[role].length > 0 ? (
          <View
            key={role}
            accessible
            accessibilityLabel={`${muscleRoleLabel(role, map[role].length)}: ${muscleNames(map[role])}`}
            style={styles.legend}
          >
            <View style={[styles.swatch, { backgroundColor: colors.muscleRole[role] }]} />
            <Text variant="caption" tone="secondary" style={styles.flex}>
              {muscleNames(map[role])}
            </Text>
            <Text variant="caption" tone="muted">
              {muscleRoleLabel(role, map[role].length)}
            </Text>
          </View>
        ) : null,
      )}
    </View>
  );
}

/** Dato a la izquierda y valor a la derecha. Con letra grande el valor baja a su línea. */
function DataRow({ title, detail, value }: { title: string; detail?: string; value: string }) {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= 1.35;

  return (
    <View
      accessible
      accessibilityLabel={[title, detail, value].filter(Boolean).join(', ')}
      style={[styles.dataRow, stacked && styles.dataRowStacked]}
    >
      <View style={stacked ? undefined : styles.flex}>
        <Text weight="semibold">{title}</Text>
        {detail ? (
          <Text variant="caption" tone="muted" numeric>
            {detail}
          </Text>
        ) : null}
      </View>
      <Text weight="semibold" numeric>
        {value}
      </Text>
    </View>
  );
}

interface TabProps {
  details: ExerciseDetails;
  unit: Unit;
  onChooseRoutine?: () => void;
}

function HistoryTab({ details, unit, onChooseRoutine }: TabProps) {
  const { sessions } = details;
  if (sessions.length === 0) {
    return (
      <MascotState
        title="Tu historial empieza aquí"
        description="Haz este ejercicio en un entreno y verás aquí tus kilos y repeticiones."
        mascotSize={120}
      >
        {onChooseRoutine ? (
          <Button title="Elegir una rutina" onPress={onChooseRoutine} fullWidth />
        ) : null}
      </MascotState>
    );
  }

  return (
    <View>
      <Text tone="secondary" numeric>
        {plural(details.sessionCount, 'sesión', 'sesiones')} · {plural(details.workingSetCount, 'serie', 'series')} ·{' '}
        {plural(details.totalReps, 'repetición', 'repeticiones')}
      </Text>
      {sessions.map((session) => (
        <DataRow
          key={`${session.workoutId}-${session.startedAt}`}
          title={formatDate(session.startedAt)}
          detail={`${plural(session.setCount, 'serie', 'series')} · ${session.totalReps} reps`}
          value={
            session.bestWeightKg > 0
              ? `${formatWeight(session.bestWeightKg, unit)} × ${session.bestWeightReps}`
              : `${session.bestSetReps} reps`
          }
        />
      ))}
    </View>
  );
}

function RecordsTab({ details, unit, onChooseRoutine }: TabProps) {
  if (details.sessions.length === 0) {
    return (
      <MascotState
        title="Aún no hay récords"
        description="Tu primera sesión ya cuenta como marca. Desde ahí, a superarla."
        mascotSize={120}
      >
        {onChooseRoutine ? (
          <Button title="Elegir una rutina" onPress={onChooseRoutine} fullWidth />
        ) : null}
      </MascotState>
    );
  }

  const { maxWeight, maxReps, maxRepsSession, maxActiveSession } = details;
  const activeSeconds = maxActiveSession?.activeSeconds;

  return (
    <View>
      {maxWeight && maxWeight.weightKg > 0 ? (
        <DataRow
          title="Más peso"
          detail={`${maxWeight.reps} reps · ${formatShortDate(maxWeight.startedAt)}`}
          value={formatWeight(maxWeight.weightKg, unit)}
        />
      ) : null}
      {maxReps ? (
        <DataRow
          title="Más reps en una serie"
          detail={[
            maxReps.weightKg > 0 ? `Con ${formatWeight(maxReps.weightKg, unit)}` : 'Peso corporal',
            formatShortDate(maxReps.startedAt),
          ].join(' · ')}
          value={`${maxReps.reps} reps`}
        />
      ) : null}
      {maxRepsSession ? (
        <DataRow
          title="Más reps en una sesión"
          detail={formatShortDate(maxRepsSession.startedAt)}
          value={`${maxRepsSession.totalReps} reps`}
        />
      ) : null}
      {maxActiveSession && activeSeconds != null ? (
        <DataRow
          title="Más tiempo activo"
          detail={`${plural(maxActiveSession.setCount, 'serie', 'series')} · ${formatShortDate(maxActiveSession.startedAt)}`}
          value={formatActiveSeconds(activeSeconds)}
        />
      ) : null}
      {/* Con una sola sesión no hay tendencia que enseñar. */}
      {details.sessions.length > 1 ? (
        <TrendCard
          sessions={details.sessions}
          unit={unit}
          metric={exerciseTrendMetric(details.sessions)}
        />
      ) : null}
    </View>
  );
}

function TrendCard({
  sessions,
  unit,
  metric,
}: {
  sessions: ExerciseSessionDetail[];
  unit: Unit;
  metric: ExerciseTrendMetric;
}) {
  const recent = sessions.slice(0, 7).reverse();
  const values = recent.map((session) =>
    metric === 'weight' ? session.bestWeightKg : session.totalReps,
  );
  const max = Math.max(...values, 1);
  const latestValue = values.at(-1) ?? 0;
  const formatValue = (value: number) =>
    metric === 'weight' ? formatWeight(value, unit) : `${value} reps`;
  const accessibilitySummary = recent
    .map(
      (session, index) =>
        `${formatShortDate(session.startedAt)}: ${formatValue(values[index])}`,
    )
    .join('; ');

  return (
    <View style={styles.trendCard}>
      <View style={styles.trendHeader}>
        <View>
          <Text variant="caption" tone="muted">
            {metric === 'weight' ? 'Tu mejor peso, última sesión' : 'Tus reps, última sesión'}
          </Text>
          <Text variant="heading" weight="bold" numeric>
            {formatValue(latestValue)}
          </Text>
        </View>
        <Text variant="caption" tone="muted">
          Últimas {recent.length}
        </Text>
      </View>
      <View
        style={styles.bars}
        accessibilityRole="image"
        accessibilityLabel={`Tendencia de las últimas ${recent.length} sesiones. ${accessibilitySummary}`}
      >
        {recent.map((session, index) => {
          const value = values[index];
          const height = Math.max(12, (value / max) * 92);
          const isLatest = index === recent.length - 1;
          return (
            <View key={`${session.workoutId}-${session.startedAt}`} style={styles.barColumn}>
              <View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: isLatest
                      ? colors.primary.DEFAULT
                      : colors.primary.glow,
                  },
                ]}
              />
              <Text variant="label" tone={isLatest ? 'brand' : 'muted'}>
                {formatDay(session.startedAt)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function safeDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function formatDate(value: string) {
  const date = safeDate(value);
  return date
    ? date.toLocaleDateString('es-ES', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Fecha sin registrar';
}

function formatShortDate(value?: string) {
  const date = safeDate(value);
  return date
    ? date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    : 'Sin fecha';
}

function formatDay(value: string) {
  const date = safeDate(value);
  return date
    ? date.toLocaleDateString('es-ES', { day: '2-digit' })
    : '—';
}

function formatActiveSeconds(value: number) {
  const seconds = Math.max(0, Math.round(value));
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return minutes > 0 ? `${minutes}m ${remainder}s` : `${remainder}s`;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.sm,
  },
  demo: {
    height: DEMO_HEIGHT,
  },
  name: {
    fontSize: 22,
    lineHeight: 30,
  },
  steps: {
    gap: spacing.lg,
  },
  step: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  stepNumber: {
    minWidth: 14,
    fontSize: 17,
    lineHeight: 26,
  },
  stepText: {
    flex: 1,
    fontSize: 17,
    lineHeight: 26,
  },
  muscles: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
  figures: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingBottom: spacing.md,
  },
  legend: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  creditsLink: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  dataRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  dataRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 2,
  },
  trendCard: {
    gap: spacing.lg,
    paddingTop: spacing.xl,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  bars: {
    height: 126,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  barColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  bar: {
    width: '62%',
    minWidth: 12,
    maxWidth: 30,
    borderRadius: radius.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
  invalidHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  invalidContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing['2xl'],
  },
});
