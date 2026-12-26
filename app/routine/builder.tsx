import { useMemo, useRef, useState } from 'react';
import { Alert, View, ScrollView, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/PressableScale';
import { Icon } from '@/components/Icon';
import { ExercisePicker } from '@/components/ExercisePicker';
import { colors, spacing, radius } from '@/theme/tokens';
import { Routine, RoutineDayExercise, nid } from '@/store/routines';
import { Goal } from '@/store/app';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import { WeekdaySelector } from '@/components/routines/WeekdaySelector';
import { firstFreeWeekday, spreadWeekdays, weekdaysShort } from '@/lib/weeklyPlan';
import { pickSplit, repsForMultipleGoals, restSecondsForMultipleGoals } from '@/lib/routineGenerator';
import { exerciseById, MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '@/data/exercises';

/**
 * Constructor rápido de rutina personalizada (onboarding).
 * Las sesiones salen de la frecuencia elegida en el onboarding: aquí se marcan sus
 * días, se eligen ejercicios y se puede agregar una sesión propia.
 */
export default function RoutineBuilder() {
  const { daysPerWeek, goalsJson } = useLocalSearchParams<{ daysPerWeek?: string; goalsJson?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabsRef = useRef<ScrollViewInstance>(null);
  const storeRoutine = useStoreRoutine();

  const daysNum = clampDays(parseInt(daysPerWeek ?? '4', 10));

  // Series/reps/descanso por defecto derivados de los objetivos del onboarding.
  const defaults = useMemo(() => {
    const goals = parseGoals(goalsJson);
    const { min, max, sets } = repsForMultipleGoals(goals);
    return { min, max, sets, rest: restSecondsForMultipleGoals(goals) };
  }, [goalsJson]);

  const [routine, setRoutine] = useState<Routine>(() => createEmptyRoutine(daysNum));
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerGroup, setPickerGroup] = useState<string>('all');
  // Portapapeles de día: guarda el índice origen (para el label) y una copia
  // de sus ejercicios. Los ids se regeneran al pegar, no al copiar, para poder
  // pegar el mismo día en varios destinos sin colisiones de id.
  const [copiedFrom, setCopiedFrom] = useState<number | null>(null);

  const day = routine.days[activeDayIdx];
  const totalExercises = routine.days.reduce((n, d) => n + d.exercises.length, 0);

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
                targetSets: defaults.sets,
                targetRepsMin: defaults.min,
                targetRepsMax: defaults.max,
                restSeconds: defaults.rest,
              },
            ],
          }
        : d,
    );
    setRoutine({ ...routine, days });
    setPickerOpen(false);
  };

  const addDay = () => {
    const free = firstFreeWeekday(routine.days);
    setRoutine({
      ...routine,
      days: [
        ...routine.days,
        {
          id: nid(),
          name: `Día ${routine.days.length + 1}`,
          exercises: [],
          weekdays: free === undefined ? undefined : [free],
        },
      ],
    });
    setActiveDayIdx(routine.days.length);
    // La pestaña nueva queda al final: se desplaza cuando ya está pintada.
    requestAnimationFrame(() => tabsRef.current?.scrollToEnd({ animated: false }));
  };

  const removeDay = () => {
    setRoutine({ ...routine, days: routine.days.filter((_, i) => i !== activeDayIdx) });
    setActiveDayIdx(Math.max(0, activeDayIdx - 1));
    setCopiedFrom(null);
  };

  const confirmRemoveDay = () => {
    if (day.exercises.length === 0) {
      removeDay();
      return;
    }
    Alert.alert('Quitar día', `Se quitará ${day.name || 'este día'} con sus ejercicios.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: removeDay },
    ]);
  };

  const removeExercise = (exId: string) => {
    const days = routine.days.map((d, i) =>
      i === activeDayIdx ? { ...d, exercises: d.exercises.filter((e) => e.id !== exId) } : d,
    );
    setRoutine({ ...routine, days });
  };

  const pasteHere = () => {
    if (copiedFrom === null) return;
    const source = routine.days[copiedFrom];
    if (!source || source.exercises.length === 0) return;
    const clones: RoutineDayExercise[] = source.exercises.map((e) => ({ ...e, id: nid() }));
    const days = routine.days.map((d, i) =>
      i === activeDayIdx ? { ...d, exercises: [...d.exercises, ...clones] } : d,
    );
    setRoutine({ ...routine, days });
  };

  const handleSave = () => {
    if (totalExercises === 0) return;
    if (!storeRoutine(routine).ok) return;
    router.replace('/(tabs)');
  };

  const canPaste = copiedFrom !== null && copiedFrom !== activeDayIdx && routine.days[copiedFrom]?.exercises.length > 0;

  return (
    <Screen scroll={false} padded={false}>
      <View
        style={{
          padding: spacing.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Text variant="title">Tu rutina</Text>
        <Text variant="body" tone="secondary" style={{ marginTop: 4 }}>
          Marca los días y agrega ejercicios a cada sesión
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 140 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Sesiones de la rutina */}
        <ScrollView
          ref={tabsRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {routine.days.map((d, i) => {
            const active = i === activeDayIdx;
            const isSource = i === copiedFrom;
            return (
              <PressableScale
                key={d.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setActiveDayIdx(i)}
                pressScale={0.95}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: radius.full,
                  backgroundColor: active ? colors.action.DEFAULT : colors.bg.elevated,
                  borderWidth: 1,
                  borderColor: active
                    ? colors.action.DEFAULT
                    : isSource
                    ? colors.primary.DEFAULT
                    : colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Text weight="bold" tone={active ? 'ink' : 'secondary'}>
                  {d.weekdays ? `${weekdaysShort(d)} · ` : ''}
                  {d.name}
                </Text>
                {d.exercises.length > 0 && (
                  <Text variant="caption" tone={active ? 'ink' : 'muted'} numeric>
                    {d.exercises.length}
                  </Text>
                )}
              </PressableScale>
            );
          })}
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Agregar día"
            onPress={addDay}
            pressScale={0.95}
            style={{
              minHeight: 44,
              justifyContent: 'center',
              paddingHorizontal: spacing.lg,
              borderRadius: radius.full,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: colors.border,
            }}
          >
            <Text tone="brand" weight="bold">+ Día</Text>
          </PressableScale>
        </ScrollView>

        <Input
          label="Nombre del día"
          value={day.name}
          onChangeText={(name) =>
            setRoutine({
              ...routine,
              days: routine.days.map((d, i) => (i === activeDayIdx ? { ...d, name } : d)),
            })
          }
          containerStyle={{ marginTop: spacing.lg }}
        />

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
          {routine.days.length > 1 ? (
            <Button title={`Quitar ${day.name || 'este día'}`} variant="ghost" size="sm" onPress={confirmRemoveDay} />
          ) : null}
        </View>

        {/* Acciones copiar/pegar del día activo */}
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
          <Button
            title={copiedFrom === activeDayIdx ? 'Día copiado' : 'Copiar día'}
            variant="ghost"
            size="sm"
            disabled={day.exercises.length === 0}
            onPress={() => setCopiedFrom(activeDayIdx)}
            style={{ flex: 1 }}
          />
          <Button
            title={canPaste ? `Pegar ${routine.days[copiedFrom!].name}` : 'Pegar'}
            variant="secondary"
            size="sm"
            disabled={!canPaste}
            onPress={pasteHere}
            style={{ flex: 1 }}
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          {day.exercises.length === 0 ? (
            <Card variant="raised" padding="xl" style={{ alignItems: 'center' }}>
              <Icon name="dumbbell" size={40} color={colors.text.muted} />
              <Text variant="heading" style={{ marginTop: spacing.sm }}>Día vacío</Text>
              <Text variant="caption" tone="secondary" style={{ marginTop: 4, textAlign: 'center' }}>
                Agrega ejercicios o copia los de otro día.
              </Text>
            </Card>
          ) : (
            day.exercises.map((e) => {
              const ex = exerciseById(e.exerciseId);
              return (
                <Animated.View
                  key={e.id}
                  entering={FadeInDown.springify().damping(18)}
                  layout={LinearTransition.springify().damping(18)}
                >
                  <Card padding="md" style={{ marginBottom: spacing.sm }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                      <View style={{ flex: 1 }}>
                        <Text weight="semibold" numberOfLines={2}>{ex?.name ?? e.exerciseId}</Text>
                        <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
                          {ex ? `${MUSCLE_GROUP_LABELS[ex.muscle]} · ${EQUIPMENT_LABELS[ex.equipment]} · ` : ''}
                          {e.targetSets}×{e.targetRepsMin}-{e.targetRepsMax}
                        </Text>
                      </View>
                      {/* Botón quitar ejercicio */}
                      <PressableScale
                        onPress={() => removeExercise(e.id)}
                        hitSlop={12}
                        pressScale={0.88}
                        haptic={false}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: colors.dangerSoft,
                          borderWidth: 1,
                          borderColor: colors.danger,
                        }}
                      >
                        <Icon name="close" size={20} color={colors.danger} />
                      </PressableScale>
                    </View>
                  </Card>
                </Animated.View>
              );
            })
          )}
        </View>

        <Button
          title="+ Agregar ejercicio"
          variant="secondary"
          onPress={() => setPickerOpen(true)}
          style={{ marginTop: spacing.md }}
          fullWidth
        />
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: spacing.lg,
          paddingBottom: insets.bottom + spacing.lg,
          backgroundColor: colors.bg.base,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          flexDirection: 'row',
          gap: spacing.md,
        }}
      >
        {/* El onboarding ya está completo al llegar aquí: "Omitir" deja al
            usuario sin rutina activa, que podrá crear luego desde Entreno. */}
        <Button
          title="Omitir"
          variant="ghost"
          onPress={() => router.replace('/(tabs)')}
        />
        <Button
          title="Guardar rutina"
          variant="primary"
          onPress={handleSave}
          disabled={totalExercises === 0}
          fullWidth
          style={{ flex: 1 }}
        />
      </View>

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

function clampDays(n: number) {
  if (!Number.isFinite(n)) return 4;
  return Math.min(6, Math.max(2, n));
}

function parseGoals(json?: string): Goal[] {
  if (!json) return ['hypertrophy'];
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as Goal[];
  } catch {
    // Param corrupto — caemos al objetivo por defecto.
  }
  return ['hypertrophy'];
}

function createEmptyRoutine(daysPerWeek: number): Routine {
  const split = pickSplit(daysPerWeek);
  return {
    id: nid(),
    name: 'Mi rutina personalizada',
    splitType: split.id,
    days: spreadWeekdays(
      split.dayNames.map((name) => ({ id: nid(), name, exercises: [] })),
      daysPerWeek,
    ),
    createdAt: new Date().toISOString(),
  };
}
