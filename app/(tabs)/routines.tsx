import { View, useWindowDimensions, type HostInstance } from 'react-native';
import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { FlatRow } from '@/components/ui/FlatRow';
import { IconButton } from '@/components/ui/IconButton';
import { PosterButton } from '@/components/ui/PosterButton';
import { PosterTitle } from '@/components/ui/PosterTitle';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/theme/tokens';
import { useRoutinesStore } from '@/store/routines';
import { useWorkoutsStore } from '@/store/workouts';
import { useAppStore } from '@/store/app';
import { dayTitle, startLabel } from '@/lib/homeToday';
import { lastTrained, rotationOrder } from '@/lib/routineSchedule';
import { daysAgoLabel } from '@/lib/weeklyActivity';
import {
  buildWeekPlan,
  describeSuggestion,
  hasWeeklyPlan,
  suggestRoutineDay,
} from '@/lib/weeklyPlan';
import { useToday } from '@/lib/useToday';
import { RotationList } from '@/components/routines/RotationList';
import { WeekPlanList } from '@/components/routines/WeekPlanList';
import { MascotState } from '@/components/MascotState';
import { calculatePlannedMuscleVolume } from '@/lib/muscleVolume';
import { MuscleVolumeMap } from '@/components/MuscleVolumeMap';
import { computeRoutineQualityScore } from '@/lib/routineQualityScore';
import { RoutineQualityCard } from '@/components/routines/RoutineQualityCard';
import { MyRoutinesSheet } from '@/components/routines/MyRoutinesSheet';

/** El detalle ocupa el ancho de la pantalla, sin caja dentro de caja. */
const DETAIL = { marginHorizontal: -spacing.lg } as const;

/** Ejercicio: qué toca, en orden o por días y, en filas, las rutinas y su análisis. */
export default function Routines() {
  const router = useRouter();
  const routines = useRoutinesStore((s) => s.routines);
  const activeId = useRoutinesStore((s) => s.activeRoutineId);
  const history = useWorkoutsStore((s) => s.history);
  const activeWorkout = useWorkoutsStore((s) => s.active);
  const profile = useAppStore((s) => s.profile);
  const weeklyGoalDays = profile?.weeklyGoalDays ?? 4;
  const daysThisWeek = useAppStore((s) => s.daysThisWeek);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTrigger, setSheetTrigger] = useState<HostInstance | number | null>(null);
  const [rowTarget, setRowTarget] = useState<HostInstance | null>(null);
  const [open, setOpen] = useState<'quality' | 'muscles' | null>(null);
  const toggle = (section: 'quality' | 'muscles') =>
    setOpen((current) => (current === section ? null : section));
  const { width } = useWindowDimensions();

  const activeRoutine = routines.find((r) => r.id === activeId) ?? routines[0] ?? null;
  const today = useToday();
  const suggestion = suggestRoutineDay(activeRoutine, history, today);
  const nextDay = suggestion?.day ?? null;
  const week = useMemo(
    () => (activeRoutine ? buildWeekPlan(activeRoutine, history, today) : []),
    [activeRoutine, history, today],
  );
  // Mismo criterio que la sugerencia: un día vacío no basta para tener plan semanal.
  const fixedDays = hasWeeklyPlan(
    activeRoutine && { days: activeRoutine.days.filter((day) => day.exercises.length > 0) },
  );
  const rotation = useMemo(
    () => (activeRoutine && !fixedDays ? rotationOrder(activeRoutine, history) : []),
    [activeRoutine, fixedDays, history],
  );
  const last = lastTrained(rotation);
  const plannedVolume = useMemo(
    () => (activeRoutine ? calculatePlannedMuscleVolume(activeRoutine, { perWeek: weeklyGoalDays }) : []),
    [activeRoutine, weeklyGoalDays],
  );
  const routineQuality = useMemo(
    () => (activeRoutine ? computeRoutineQualityScore(activeRoutine, weeklyGoalDays) : null),
    [activeRoutine, weeklyGoalDays],
  );
  const activeWorkoutDay = activeRoutine?.days.find(
    (day) => day.id === activeWorkout?.routineDayId,
  );

  const openWorkout = () => {
    if (activeWorkout) {
      if (activeWorkoutDay && activeRoutine) {
        router.push({
          pathname: '/workout/active',
          params: { routineId: activeRoutine.id, dayId: activeWorkoutDay.id },
        });
      } else {
        router.push('/workout/active');
      }
      return;
    }
    if (!activeRoutine || !nextDay) return;
    router.push({
      pathname: '/workout/active',
      params: { routineId: activeRoutine.id, dayId: nextDay.id },
    });
  };

  const startDay = (dayId: string) => {
    if (!activeRoutine) return;
    router.push({
      pathname: '/workout/active',
      params: { routineId: activeRoutine.id, dayId },
    });
  };

  const editRoutine = () => {
    if (!activeRoutine) return;
    // Se abre en la sesión que toca, que es la que se suele querer ajustar.
    router.push({
      pathname: '/routine/[id]',
      params: { id: activeRoutine.id, dayId: activeWorkoutDay?.id ?? suggestion?.day.id },
    });
  };

  const detail = activeWorkout
    ? `${activeWorkout.routineName ?? 'Sesión abierta'}, en curso`
    : suggestion
      ? suggestion.reason === 'rotation'
        ? last?.lastAt
          ? lastTrainedLabel(dayTitle(last.day), last.lastAt, today)
          : 'Tu primera sesión de esta rutina'
        : describeSuggestion(suggestion)
      : activeRoutine
        ? 'A tu rutina le faltan ejercicios'
        : 'Elige qué vas a entrenar';

  // Un nombre muy largo no cabe en el titular: se lee entero en la lista.
  const title =
    !activeWorkout && suggestion?.reason === 'rotation'
      ? startLabel(suggestion.day) === 'Empezar'
        ? { lead: 'Tu próxima', accent: 'sesión.' }
        : { lead: 'Te toca', accent: `${dayTitle(suggestion.day)}.` }
      : { lead: 'Tu', accent: fixedDays || !activeRoutine ? 'semana.' : 'rutina.' };

  return (
    <Screen inTabs>
      <PosterTitle
        lead={title.lead}
        accent={title.accent}
        lines={2}
        detail={detail}
        size={width < 360 ? 25 : 30}
        actions={
          activeRoutine ? (
            <IconButton
              name="plus"
              accessibilityLabel="Agregar rutina"
              accessibilityHint="Abre tus rutinas para crear otra"
              onPress={(event) => {
                setSheetTrigger(event.currentTarget);
                setSheetOpen(true);
              }}
              size="lg"
              iconColor={colors.text.primary}
              haptic={false}
              style={{ width: 44, height: 44, marginRight: -spacing.sm }}
            />
          ) : undefined
        }
      />

      {!activeRoutine ? (
        <MascotState
          title="Construyamos tu primera rutina"
          description="Elige una plantilla o créala desde cero."
          mascotSize={168}
          style={{ marginTop: spacing.xl }}
        >
          <PosterButton
            title="Elegir plantilla"
            onPress={() => router.push('/routine/templates')}
          />
          <Button
            title="Crear desde cero"
            variant="ghost"
            onPress={() => router.push({ pathname: '/routine/[id]', params: { id: 'new' } })}
            fullWidth
          />
        </MascotState>
      ) : (
        <>
          {activeWorkout || nextDay ? (
            <PosterButton
              title={activeWorkout ? 'Continuar' : startLabel(nextDay!)}
              onPress={openWorkout}
              style={{ marginTop: spacing.lg }}
            />
          ) : null}

          <View style={{ marginTop: spacing.xl, marginBottom: spacing.lg }}>
            {fixedDays ? (
              <WeekPlanList week={week} disabled={!!activeWorkout} onStartDay={startDay} />
            ) : (
              <>
                <WeekGoalBar done={daysThisWeek} goal={weeklyGoalDays} />
                <RotationList
                  entries={rotation}
                  today={today}
                  disabled={!!activeWorkout}
                  onStartDay={startDay}
                />
              </>
            )}
          </View>

          <FlatRow
            title="Editar rutina"
            accessibilityHint="Cambia los ejercicios, las series y los días"
            subtitle={activeWorkout ? 'Se aplica a tu próximo entreno' : undefined}
            onPress={editRoutine}
          />
          <FlatRow
            title="Cómo entrenas"
            value={fixedDays ? 'Días fijos' : 'En orden'}
            accessibilityHint="Elige entre entrenar en orden o en días fijos"
            onPress={() => router.push({ pathname: '/routine/schedule', params: { id: activeRoutine.id } })}
          />
          <View ref={setRowTarget} collapsable={false}>
            <FlatRow
              title="Mis rutinas"
              value={activeRoutine.name}
              accessibilityHint="Cambiar, duplicar, borrar o crear rutinas"
              onPress={() => {
                setSheetTrigger(rowTarget);
                setSheetOpen(true);
              }}
            />
          </View>
          {routineQuality ? (
            <>
              <FlatRow
                title="Calidad de la rutina"
                value={routineQuality.label}
                expanded={open === 'quality'}
                accessibilityHint="Muestra cómo se calcula"
                onPress={() => toggle('quality')}
              />
              {open === 'quality' ? (
                <RoutineQualityCard result={routineQuality} style={DETAIL} />
              ) : null}
            </>
          ) : null}
          <FlatRow
            title="Músculos de la rutina"
            expanded={open === 'muscles'}
            accessibilityHint="Muestra el volumen semanal por músculo"
            onPress={() => toggle('muscles')}
          />
          {open === 'muscles' ? (
            <MuscleVolumeMap
              results={plannedVolume}
              title="Volumen semanal de la rutina"
              subtitle="Estimación por series principales y secundarias. Toca un músculo."
              frequencyUnit="días/semana"
              gender={profile?.sex ?? 'male'}
              style={DETAIL}
            />
          ) : null}
        </>
      )}
      <MyRoutinesSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        returnFocusTarget={sheetTrigger}
      />
    </Screen>
  );
}

/** "Ayer hiciste Upper". */
function lastTrainedLabel(name: string, iso: string, today: Date): string {
  const when = daysAgoLabel(iso, today);
  return `${when[0].toUpperCase()}${when.slice(1)} hiciste ${name}`;
}

/** Avance de la meta semanal, sin decir qué día falta. */
function WeekGoalBar({ done, goal }: { done: number; goal: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`Esta semana llevas ${done} de ${goal} días`}
      style={{ gap: spacing.sm, marginBottom: spacing.md }}
    >
      <Text variant="caption" tone="secondary" numeric>
        Esta semana: {done} de {goal}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {Array.from({ length: goal }, (_, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              height: 8,
              borderRadius: radius.sm,
              backgroundColor: index < done ? colors.primary.DEFAULT : colors.bg.raised,
            }}
          />
        ))}
      </View>
    </View>
  );
}
