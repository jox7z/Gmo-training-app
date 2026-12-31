import { useMemo, useRef, useState } from 'react';
import { Alert, View, ScrollView, type ScrollViewInstance } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Icon } from '@/components/Icon';
import { ExercisePicker } from '@/components/ExercisePicker';
import { colors, spacing, radius } from '@/theme/tokens';
import { Routine, RoutineDayExercise, nid } from '@/store/routines';
import { Goal } from '@/store/app';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import { nextSessionName, sessionName, withSessionNames } from '@/lib/weeklyPlan';
import { SessionNameInput } from '@/components/routines/SessionNameInput';
import { RoutineExerciseRow } from '@/components/routines/RoutineExerciseRow';
import { pickSplit, repsForMultipleGoals, restSecondsForMultipleGoals } from '@/lib/routineGenerator';

/**
 * Constructor rápido de rutina personalizada (onboarding).
 * Las sesiones salen de la frecuencia elegida en el onboarding y se entrenan en
 * orden: aquí se eligen ejercicios y se puede agregar una sesión propia.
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
    setRoutine({
      ...routine,
      days: [
        ...routine.days,
        {
          id: nid(),
          name: nextSessionName(routine.days),
          exercises: [],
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
    Alert.alert('Quitar día', `Se quitará ${sessionName(day, activeDayIdx)} con sus ejercicios.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: removeDay },
    ]);
  };

  const updateExercise = (exId: string, patch: Partial<RoutineDayExercise>) => {
    const days = routine.days.map((d, i) =>
      i === activeDayIdx
        ? { ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, ...patch } : e)) }
        : d,
    );
    setRoutine({ ...routine, days });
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
    if (!storeRoutine({ ...routine, days: withSessionNames(routine.days) }).ok) return;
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
          Agrega ejercicios a cada sesión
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
                  borderRadius: radius.sm,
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
                  {sessionName(d, i)}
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
              borderRadius: radius.sm,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: colors.border,
            }}
          >
            <Text tone="brand" weight="bold">+ Día</Text>
          </PressableScale>
        </ScrollView>

        <View style={{ marginTop: spacing.lg }}>
          <SessionNameInput
            key={day.id}
            name={day.name}
            onChange={(name) =>
              setRoutine({
                ...routine,
                days: routine.days.map((d, i) => (i === activeDayIdx ? { ...d, name } : d)),
              })
            }
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          {day.exercises.length === 0 ? (
            <Card variant="section" padding="xl" style={{ alignItems: 'center' }}>
              <Icon name="dumbbell" size={40} color={colors.text.muted} />
              <Text variant="heading" style={{ marginTop: spacing.sm }}>Día vacío</Text>
              <Text variant="caption" tone="secondary" style={{ marginTop: 4, textAlign: 'center' }}>
                Agrega ejercicios o copia los de otro día.
              </Text>
            </Card>
          ) : (
            day.exercises.map((e) => (
              <RoutineExerciseRow
                key={e.id}
                exercise={e}
                onChangeSets={(targetSets) => updateExercise(e.id, { targetSets })}
                onChangeRest={(restTimerSeconds) => updateExercise(e.id, { restTimerSeconds })}
                onRemove={() => removeExercise(e.id)}
              />
            ))
          )}
        </View>

        <Button
          title="+ Agregar ejercicio"
          variant="secondary"
          onPress={() => setPickerOpen(true)}
          style={{ marginTop: spacing.md }}
          fullWidth
        />

        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          {routine.days.length > 1 ? (
            <Button title={`Quitar ${sessionName(day, activeDayIdx)}`} variant="ghost" size="sm" onPress={confirmRemoveDay} />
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
            title={canPaste ? `Pegar ${sessionName(routine.days[copiedFrom!], copiedFrom!)}` : 'Pegar'}
            variant="secondary"
            size="sm"
            disabled={!canPaste}
            onPress={pasteHere}
            style={{ flex: 1 }}
          />
        </View>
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
    days: split.dayNames.map((name) => ({ id: nid(), name, exercises: [] })),
    createdAt: new Date().toISOString(),
  };
}
