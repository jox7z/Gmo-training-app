import { useState, useMemo } from 'react';
import { Alert, View, ScrollView } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { firstFreeWeekday, spreadWeekdays, weekdaysShort } from '@/lib/weeklyPlan';
import { WeekdaySelector } from '@/components/routines/WeekdaySelector';
import { exerciseById } from '@/data/exercises';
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
  days: [{ id: nid(), name: 'Día 1', weekdays: [0], exercises: [] }],
  createdAt: new Date().toISOString(),
});

export default function RoutineEditor() {
  const { id, origin } = useLocalSearchParams<{ id: string; origin?: string }>();
  const router = useRouter();
  const requestMainTab = useMainTabsStore((state) => state.requestTab);
  const existing = useRoutinesStore((s) => s.routines.find((r) => r.id === id));
  const storeRoutine = useStoreRoutine();
  const profile = useAppStore((s) => s.profile);

  const [routine, setRoutine] = useState<Routine>(existing ?? EMPTY_ROUTINE());
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerGroup, setPickerGroup] = useState<string>('all');

  // Los ids se regeneran al pegar para poder pegar el mismo día varias veces.
  const [copiedDayId, setCopiedDayId] = useState<string | null>(null);

  const day = routine.days[activeDayIdx];
  const copiedDay = routine.days.find((d) => d.id === copiedDayId);
  const canPaste = !!copiedDay?.exercises.length && copiedDay.id !== day.id;
  const hasExercises = routine.days.some((d) => d.exercises.length > 0);
  const plannedVolume = useMemo(
    () => calculatePlannedMuscleVolume(routine),
    [routine],
  );
  const routineQuality = useMemo(
    () => computeRoutineQualityScore(routine),
    [routine],
  );

  const addDay = () => {
    const free = firstFreeWeekday(routine.days);
    const newDay: RoutineDay = {
      id: nid(),
      name: `Día ${routine.days.length + 1}`,
      exercises: [],
      weekdays: free === undefined ? undefined : [free],
    };
    setRoutine({ ...routine, days: [...routine.days, newDay] });
    setActiveDayIdx(routine.days.length);
  };

  const applyWorkWeek = () => {
    const days = Array.from({ length: 5 }, (_, i): RoutineDay =>
      routine.days[i] ?? { id: nid(), name: `Día ${i + 1}`, exercises: [] },
    );
    setRoutine({ ...routine, days: spreadWeekdays(days) });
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

  const handleSave = () => {
    if (!hasExercises) {
      Alert.alert('Rutina vacía', 'Agrega al menos un ejercicio antes de guardar.');
      return;
    }
    // Con el límite, el hook avisa con un toast y nos quedamos editando.
    if (!storeRoutine(routine).ok) return;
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
          Editar rutina
        </Text>
        <Button title="Guardar" size="sm" onPress={handleSave} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
      >
        <Input
          label="Nombre de la rutina"
          value={routine.name}
          onChangeText={(name) => setRoutine({ ...routine, name })}
        />
        {!hasExercises && routine.days.length < 5 ? (
          <Button
            title="Crear 5 días: lunes a viernes"
            variant="secondary"
            onPress={applyWorkWeek}
            style={{ marginTop: spacing.lg }}
            fullWidth
          />
        ) : null}
        {/* Tabs de días */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginTop: spacing.xl }}
        >
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {routine.days.map((d, i) => {
              const active = i === activeDayIdx;
              return (
                // Tab de día — escala suave; long-press para eliminar
                <PressableScale
                  key={d.id}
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

        <View style={{ marginTop: spacing.lg }}>
          <Input label="Nombre del día" value={day.name} onChangeText={updateDayName} />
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

        <View style={{ marginTop: spacing.lg }}>
          {day.exercises.length === 0 && (
            <Card variant="section" padding="xl" style={{ alignItems: 'center' }}>
              <Icon name="dumbbell" size={40} color={colors.text.muted} />
              <Text variant="heading" style={{ marginTop: spacing.sm }}>Día vacío</Text>
              <Text variant="caption" tone="secondary" style={{ marginTop: 4 }}>
                Agrega ejercicios para empezar.
              </Text>
            </Card>
          )}
          {day.exercises.map((e) => {
            const ex = exerciseById(e.exerciseId);
            return (
              // Animated.View para animar inserción/eliminación de ejercicios
              <Animated.View
                key={e.id}
                entering={FadeInDown.springify().damping(18)}
                layout={LinearTransition.springify().damping(18)}
              >
                <Card padding="md" style={{ marginBottom: spacing.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    {/* Columna central: nombre + steppers */}
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Text
                        weight="semibold"
                        numberOfLines={2}
                        style={{ textAlign: 'center', marginBottom: spacing.sm }}
                      >
                        {ex?.name ?? e.exerciseId}
                      </Text>
                      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.lg }}>
                        <StepperField
                          label="Sets"
                          value={e.targetSets}
                          min={1}
                          max={20}
                          step={1}
                          onChange={(v) => updateExercise(e.id, { targetSets: v })}
                        />
                      </View>
                    </View>
                    {/* Botón quitar — icono pequeño con escala 0.88 */}
                    <PressableScale
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${ex?.name ?? 'ejercicio'}`}
                      onPress={() => removeExercise(e.id)}
                      hitSlop={12}
                      pressScale={0.88}
                      haptic={false}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: radius.full,
                        alignItems: 'center' as const,
                        justifyContent: 'center' as const,
                        backgroundColor: colors.dangerSoft,
                        borderWidth: 1,
                        borderColor: colors.danger,
                      }}
                    >
                      <Icon name="close" size={22} color={colors.danger} />
                    </PressableScale>
                  </View>
                </Card>
              </Animated.View>
            );
          })}
        </View>

        <Button
          title="+ Agregar ejercicio"
          variant="secondary"
          onPress={() => setPickerOpen(true)}
          style={{ marginTop: spacing.md }}
          fullWidth
        />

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

function StepperField({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));
  const display = format ? format(value) : String(value);
  const decrementDisabled = value <= min;
  const incrementDisabled = value >= max;

  return (
    <View style={{ alignItems: 'center' }}>
      <Text
        variant="caption"
        tone="muted"
        style={{ marginBottom: 6, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}
      >
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        {/* Botón decrementar — escala 0.9, hitSlop generoso */}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Disminuir ${label}`}
          accessibilityState={{ disabled: decrementDisabled }}
          disabled={decrementDisabled}
          onPress={dec}
          hitSlop={10}
          pressScale={0.9}
          style={[
            {
              width: 44,
              height: 44,
              borderRadius: radius.full,
              backgroundColor: colors.bg.elevated,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            },
            decrementDisabled && { opacity: 0.4 },
          ]}
        >
          <Text weight="bold" style={{ fontSize: 18, lineHeight: 20, color: colors.text.primary }}>−</Text>
        </PressableScale>
        <Text weight="bold" style={{ minWidth: 44, textAlign: 'center', fontSize: 22 }}>
          {display}
        </Text>
        {/* Botón incrementar */}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label}`}
          accessibilityState={{ disabled: incrementDisabled }}
          disabled={incrementDisabled}
          onPress={inc}
          hitSlop={10}
          pressScale={0.9}
          style={[
            {
              width: 44,
              height: 44,
              borderRadius: radius.full,
              backgroundColor: colors.bg.elevated,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            },
            incrementDisabled && { opacity: 0.4 },
          ]}
        >
          <Text weight="bold" style={{ fontSize: 18, lineHeight: 20, color: colors.text.primary }}>+</Text>
        </PressableScale>
      </View>
    </View>
  );
}
