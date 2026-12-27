import { useMemo, useRef, useState } from 'react';
import { Alert, Platform, View, ScrollView, type ScrollViewInstance } from 'react-native';
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/PressableScale';
import { colors, spacing, radius } from '@/theme/tokens';
import { useRoutinesStore, Routine, RoutineDay, RoutineDayExercise, nid } from '@/store/routines';
import { useAppStore } from '@/store/app';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import { firstFreeWeekday, hasWeeklyPlan, weekdaysShort } from '@/lib/weeklyPlan';
import { RoutineExerciseRow } from '@/components/routines/RoutineExerciseRow';
import { WeekdaySelector } from '@/components/routines/WeekdaySelector';
import { Icon } from '@/components/Icon';
import { ExercisePicker } from '@/components/ExercisePicker';
import { useMainTabsStore } from '@/store/mainTabs';
import { calculatePlannedMuscleVolume } from '@/lib/muscleVolume';
import { MuscleVolumeMap } from '@/components/MuscleVolumeMap';
import { computeRoutineQualityScore } from '@/lib/routineQualityScore';
import { RoutineQualityCard } from '@/components/routines/RoutineQualityCard';

const EMPTY_ROUTINE = (): Routine => ({
  id: nid(),
  name: 'Nueva rutina',
  splitType: 'custom',
  days: [{ id: nid(), name: 'Día 1', exercises: [] }],
  createdAt: new Date().toISOString(),
});

export default function RoutineEditor() {
  const { id, origin, dayId } = useLocalSearchParams<{
    id: string;
    origin?: string;
    dayId?: string;
  }>();
  const router = useRouter();
  const requestMainTab = useMainTabsStore((state) => state.requestTab);
  const existing = useRoutinesStore((s) => s.routines.find((r) => r.id === id));
  const storeRoutine = useStoreRoutine();
  const profile = useAppStore((s) => s.profile);
  const perWeek = profile?.weeklyGoalDays;

  const [initial] = useState<Routine>(() => existing ?? EMPTY_ROUTINE());
  const [routine, setRoutine] = useState(initial);
  // En orden no hay días que marcar. Se fija al abrir: quitar el último no oculta el selector.
  const fixedDays = hasWeeklyPlan(initial);
  const [activeDayIdx, setActiveDayIdx] = useState(() =>
    Math.max(0, routine.days.findIndex((d) => d.id === dayId)),
  );
  const tabsRef = useRef<ScrollViewInstance>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerGroup, setPickerGroup] = useState<string>('all');

  // Los ids se regeneran al pegar para poder pegar el mismo día varias veces.
  const [copiedDayId, setCopiedDayId] = useState<string | null>(null);

  const day = routine.days[activeDayIdx];
  const copiedDay = routine.days.find((d) => d.id === copiedDayId);
  const canPaste = !!copiedDay?.exercises.length && copiedDay.id !== day.id;
  const hasExercises = routine.days.some((d) => d.exercises.length > 0);
  const plannedVolume = useMemo(
    () => calculatePlannedMuscleVolume(routine, { perWeek }),
    [perWeek, routine],
  );
  const routineQuality = useMemo(
    () => computeRoutineQualityScore(routine, perWeek),
    [perWeek, routine],
  );

  const addDay = () => {
    const free = fixedDays ? firstFreeWeekday(routine.days) : undefined;
    const newDay: RoutineDay = {
      id: nid(),
      name: `Día ${routine.days.length + 1}`,
      exercises: [],
      weekdays: free === undefined ? undefined : [free],
    };
    setRoutine({ ...routine, days: [...routine.days, newDay] });
    setActiveDayIdx(routine.days.length);
  };

  const createFiveDays = () => {
    const days = Array.from({ length: 5 }, (_, i): RoutineDay =>
      routine.days[i] ?? { id: nid(), name: `Día ${i + 1}`, exercises: [] },
    );
    setRoutine({ ...routine, days });
  };

  const pasteDay = () => {
    if (!copiedDay) return;
    const clones = copiedDay.exercises.map((e) => ({ ...e, id: nid() }));
    const days = routine.days.map((d, i) =>
      i === activeDayIdx ? { ...d, exercises: [...d.exercises, ...clones] } : d,
    );
    setRoutine({ ...routine, days });
  };

  const removeDay = (idx: number) => {
    if (routine.days.length === 1) return;
    const days = routine.days.filter((_, i) => i !== idx);
    setRoutine({ ...routine, days });
    setActiveDayIdx(Math.max(0, idx - 1));
  };

  const confirmRemoveDay = (idx: number) => {
    if (routine.days.length === 1) return;
    Alert.alert(
      'Eliminar día',
      `Se eliminará ${routine.days[idx]?.name ?? 'este día'} y sus ejercicios.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => removeDay(idx),
        },
      ],
    );
  };

  const updateDayName = (name: string) => {
    const days = routine.days.map((d, i) => (i === activeDayIdx ? { ...d, name } : d));
    setRoutine({ ...routine, days });
  };

  const addExercise = (exerciseId: string) => {
    const days = routine.days.map((d, i) =>
      i === activeDayIdx
        ? {
            ...d,
            exercises: [
              ...d.exercises,
              {
                id: nid(),
                exerciseId,
                targetSets: 3,
                targetRepsMin: 8,
                targetRepsMax: 12,
                restSeconds: 90,
              },
            ],
          }
        : d,
    );
    setRoutine({ ...routine, days });
    setPickerOpen(false);
  };

  const removeExercise = (exId: string) => {
    const days = routine.days.map((d, i) =>
      i === activeDayIdx ? { ...d, exercises: d.exercises.filter((e) => e.id !== exId) } : d,
    );
    setRoutine({ ...routine, days });
  };

  const updateExercise = (exId: string, patch: Partial<RoutineDayExercise>) => {
    const days = routine.days.map((d, i) =>
      i === activeDayIdx
        ? {
            ...d,
            exercises: d.exercises.map((e) =>
              e.id === exId ? { ...e, ...patch } : e,
            ),
          }
        : d,
    );
    setRoutine({ ...routine, days });
  };

  // Cubre la ✕, el botón atrás de Android y deslizar en iPhone. En web no hay `Alert`.
  const [leaving, setLeaving] = useState(false);
  const allowLeaving = usePreventRemove(
    // Sin perfil la sesión se cerró: nada debe retener el editor ni guardar para otra cuenta.
    routine !== initial && !leaving && profile !== null && Platform.OS !== 'web',
    ({ repeat }) => {
      Alert.alert('¿Descartar los cambios?', 'Lo que cambiaste en esta rutina no se ha guardado.', [
        { text: 'Seguir editando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            setLeaving(true);
            repeat();
          },
        },
      ]);
    },
  );

  const handleSave = () => {
    if (!hasExercises) {
      Alert.alert('Rutina vacía', 'Agrega al menos un ejercicio antes de guardar.');
      return;
    }
    // Con el límite, el hook avisa con un toast y nos quedamos editando.
    if (!storeRoutine(routine).ok) return;
    setLeaving(true);
    allowLeaving();
    if (origin === 'onboarding') {
      requestMainTab('routines');
      router.replace('/(tabs)');
      return;
    }
    router.back();
  };

  const handleClose = () => {
    if (origin === 'onboarding') {
      requestMainTab('routines');
      router.replace('/(tabs)');
      return;
    }
    router.back();
  };

  // Al crear se nombra primero; al editar, los ejercicios van antes.
  const nameInput = (
    <Input
      label="Nombre de la rutina"
      value={routine.name}
      onChangeText={(name) => setRoutine({ ...routine, name })}
      containerStyle={existing ? { marginTop: spacing.lg } : undefined}
    />
  );

  return (
    <Screen scroll={false} padded={false}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: spacing.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        {/* Botón cerrar — icono pequeño, escala 0.9 */}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Cerrar editor de rutina"
          onPress={handleClose}
          hitSlop={12}
          pressScale={0.9}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text variant="heading" tone="muted">✕</Text>
        </PressableScale>
        <Text variant="heading" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>
          {existing ? 'Editar rutina' : 'Nueva rutina'}
        </Text>
        <Button title="Guardar" size="sm" onPress={handleSave} />
      </View>

      {/* Fijas: cambiar de sesión siempre está a mano, también al asignar días. */}
      <ScrollView
        ref={tabsRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ padding: spacing.lg }}
      >
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {routine.days.map((d, i) => {
            const active = i === activeDayIdx;
            return (
              // Tab de día — escala suave; long-press para eliminar
              <PressableScale
                key={d.id}
                onLayout={
                  active
                    ? ({ nativeEvent }) =>
                        tabsRef.current?.scrollTo({
                          x: Math.max(0, nativeEvent.layout.x - spacing.lg),
                          animated: false,
                        })
                    : undefined
                }
                accessibilityRole="tab"
                accessibilityLabel={d.name}
                accessibilityHint={
                  routine.days.length > 1
                    ? 'Mantén presionado para eliminar este día'
                    : undefined
                }
                accessibilityState={{ selected: active }}
                onPress={() => setActiveDayIdx(i)}
                onLongPress={() => confirmRemoveDay(i)}
                pressScale={0.95}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: radius.sm,
                  backgroundColor: active ? colors.action.DEFAULT : colors.bg.elevated,
                  borderWidth: 1,
                  borderColor: active ? colors.action.DEFAULT : colors.border,
                  minHeight: 44,
                  justifyContent: 'center',
                }}
              >
                <Text
                  weight="bold"
                  style={{
                    color: active ? colors.ink : colors.text.secondary,
                  }}
                >
                  {d.weekdays ? `${weekdaysShort(d)} · ` : ''}
                  {d.name}
                </Text>
              </PressableScale>
            );
          })}
          {/* Botón añadir día */}
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Agregar día"
            onPress={addDay}
            pressScale={0.95}
            style={{
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: colors.border,
              minHeight: 44,
              justifyContent: 'center',
            }}
          >
            <Text tone="brand" weight="bold">+ Día</Text>
          </PressableScale>
        </View>
      </ScrollView>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        {existing ? null : <View style={{ marginBottom: spacing.xl }}>{nameInput}</View>}
        {!hasExercises && routine.days.length < 5 ? (
          <Button
            title="Crear 5 días"
            variant="secondary"
            onPress={createFiveDays}
            style={{ marginBottom: spacing.lg }}
            fullWidth
          />
        ) : null}
        <View>
          {day.exercises.length === 0 && (
            <Card variant="section" padding="xl" style={{ alignItems: 'center' }}>
              <Icon name="dumbbell" size={40} color={colors.text.muted} />
              <Text variant="heading" style={{ marginTop: spacing.sm }}>Día vacío</Text>
              <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
                Agrega ejercicios para empezar.
              </Text>
            </Card>
          )}
          {day.exercises.map((e) => (
            <RoutineExerciseRow
              key={e.id}
              exercise={e}
              onChangeSets={(targetSets) => updateExercise(e.id, { targetSets })}
              onRemove={() => removeExercise(e.id)}
            />
          ))}
        </View>

        <Button
          title="+ Agregar ejercicio"
          variant="secondary"
          onPress={() => setPickerOpen(true)}
          style={{ marginTop: spacing.md }}
          fullWidth
        />

        <View
          style={{ marginTop: spacing['2xl'] }}
        >
          <Input label="Nombre del día" value={day.name} onChangeText={updateDayName} />
          {fixedDays ? (
            <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
              <Text variant="label" tone="muted">Días en que toca</Text>
              <WeekdaySelector
                days={routine.days}
                dayId={day.id}
                onChange={(days) => setRoutine({ ...routine, days })}
              />
              <Text variant="caption" tone="muted">
                Puedes marcar varios. Si un día es de otra sesión, pasa a esta.
              </Text>
            </View>
          ) : null}
          {routine.days.length > 1 ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
              <Button
                title={copiedDayId === day.id ? 'Día copiado' : 'Copiar día'}
                variant="ghost"
                size="sm"
                disabled={day.exercises.length === 0}
                onPress={() => setCopiedDayId(day.id)}
                style={{ flex: 1 }}
              />
              <Button
                title={canPaste && copiedDay ? `Pegar ${copiedDay.name}` : 'Pegar'}
                variant="secondary"
                size="sm"
                disabled={!canPaste}
                onPress={pasteDay}
                style={{ flex: 1 }}
              />
            </View>
          ) : null}
          {routine.days.length > 1 ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`Eliminar ${day.name}`}
              accessibilityHint="Pide confirmación antes de eliminar el día y sus ejercicios"
              onPress={() => confirmRemoveDay(activeDayIdx)}
              haptic={false}
              style={{
                alignSelf: 'flex-end',
                justifyContent: 'center',
                minHeight: 44,
                paddingHorizontal: spacing.sm,
              }}
            >
              <Text variant="caption" tone="danger" weight="bold">
                Eliminar día
              </Text>
            </PressableScale>
          ) : null}
        </View>

        {existing ? nameInput : null}

        <RoutineQualityCard
          result={routineQuality}
          style={{ marginTop: spacing['2xl'] }}
        />
        <MuscleVolumeMap
          results={plannedVolume}
          title="Mapa de tu rutina"
          subtitle="Se actualiza mientras agregas ejercicios y series."
          frequencyUnit="días/semana"
          gender={profile?.sex ?? 'male'}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>

      <ExercisePicker
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        group={pickerGroup}
        onGroupChange={setPickerGroup}
        onSelect={addExercise}
      />
    </Screen>
  );
}
