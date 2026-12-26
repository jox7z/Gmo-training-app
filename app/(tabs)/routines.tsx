import { View, useWindowDimensions, type HostInstance } from 'react-native';
import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { FlatRow } from '@/components/ui/FlatRow';
import { IconButton } from '@/components/ui/IconButton';
import { PosterButton } from '@/components/ui/PosterButton';
import { PosterTitle } from '@/components/ui/PosterTitle';
import { colors, spacing } from '@/theme/tokens';
import { useRoutinesStore } from '@/store/routines';
import { useWorkoutsStore } from '@/store/workouts';
import { useAppStore } from '@/store/app';
import { startLabel } from '@/lib/homeToday';
import {
  buildWeekPlan,
  describeSuggestion,
  hasWeeklyPlan,
  suggestRoutineDay,
} from '@/lib/weeklyPlan';
import { useToday } from '@/lib/useToday';
import { WeekPlanList } from '@/components/routines/WeekPlanList';
import { MascotState } from '@/components/MascotState';
import { calculatePlannedMuscleVolume } from '@/lib/muscleVolume';
import { MuscleVolumeMap } from '@/components/MuscleVolumeMap';
import { computeRoutineQualityScore } from '@/lib/routineQualityScore';
import { RoutineQualityCard } from '@/components/routines/RoutineQualityCard';
import { MyRoutinesSheet } from '@/components/routines/MyRoutinesSheet';

/** El detalle ocupa el ancho de la pantalla, sin caja dentro de caja. */
const DETAIL = { marginHorizontal: -spacing.lg } as const;

/** Ejercicio: qué toca, la semana y, en filas, las rutinas y su análisis. */
export default function Routines() {
  const router = useRouter();
  const routines = useRoutinesStore((s) => s.routines);
  const activeId = useRoutinesStore((s) => s.activeRoutineId);
  const history = useWorkoutsStore((s) => s.history);
  const activeWorkout = useWorkoutsStore((s) => s.active);
  const profile = useAppStore((s) => s.profile);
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
  const plannedVolume = useMemo(
    () => (activeRoutine ? calculatePlannedMuscleVolume(activeRoutine) : []),
    [activeRoutine],
  );
  const routineQuality = useMemo(
    () => (activeRoutine ? computeRoutineQualityScore(activeRoutine) : null),
    [activeRoutine],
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

  const editRoutine = (focus?: 'days') => {
    if (!activeRoutine) return;
    // Se abre en la sesión que toca, que es la que se suele querer ajustar.
    router.push({
      pathname: '/routine/[id]',
      params: { id: activeRoutine.id, dayId: activeWorkoutDay?.id ?? suggestion?.day.id, focus },
    });
  };

  const detail = activeWorkout
    ? `${activeWorkout.routineName ?? 'Sesión abierta'}, en curso`
    : suggestion
      ? describeSuggestion(suggestion)
      : activeRoutine
        ? 'A tu rutina le faltan ejercicios'
        : 'Elige qué vas a entrenar';

  return (
    <Screen inTabs>
      <PosterTitle
        lead="Tu"
        accent="semana."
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
            <WeekPlanList
              week={week}
              planned={hasWeeklyPlan(activeRoutine)}
              disabled={!!activeWorkout}
              onStartDay={startDay}
              onAssign={() => editRoutine('days')}
            />
          </View>

          <FlatRow
            title="Editar rutina"
            accessibilityHint="Cambia los ejercicios, las series y los días"
            subtitle={activeWorkout ? 'Se aplica a tu próximo entreno' : undefined}
            onPress={() => editRoutine()}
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
