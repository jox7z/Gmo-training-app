import { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Icon } from '@/components/Icon';
import { ExercisePicker } from '@/components/ExercisePicker';
import { colors, spacing, radius } from '@/theme/tokens';
import { useRoutinesStore, Routine, RoutineDayExercise, nid } from '@/store/routines';
import { useAppStore, Goal, LOCAL_USER_ID } from '@/store/app';
import { saveRoutine } from '@/lib/repos/routines';
import { isSupabaseConfigured } from '@/lib/supabase';
import { pickSplit, repsForMultipleGoals, restSecondsForMultipleGoals } from '@/lib/routineGenerator';
import { exerciseById, MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '@/data/exercises';

/**
 * Constructor rápido de rutina personalizada (onboarding).
 * A diferencia del editor completo (`routine/[id].tsx`) los días vienen fijados
 * por la frecuencia elegida en el onboarding: aquí solo se eligen ejercicios,
 * con copiar/pegar entre días para montar splits simétricos rápido.
 */
export default function RoutineBuilder() {
  const { daysPerWeek, goalsJson } = useLocalSearchParams<{ daysPerWeek?: string; goalsJson?: string }>();
  const router = useRouter();
  const upsert = useRoutinesStore((s) => s.upsertRoutine);
  const setActive = useRoutinesStore((s) => s.setActiveRoutine);
  const profile = useAppStore((s) => s.profile);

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
  const [saving, setSaving] = useState(false);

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

  const handleSave = async () => {
    if (totalExercises === 0 || saving) return;
    setSaving(true);
    try {
      upsert(routine);
      setActive(routine.id);
      const userId = profile?.id;
      if (isSupabaseConfigured && userId && userId !== LOCAL_USER_ID) {
        await saveRoutine(userId, routine).catch(() => {});
      }
      router.replace('/(tabs)');
    } finally {
      setSaving(false);
    }
  };

  const canPaste = copiedFrom !== null && copiedFrom !== activeDayIdx && routine.days[copiedFrom]?.exercises.length > 0;

  return (
    <Screen padded={false}>
      <View
        style={{
          padding: spacing.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Text variant="title">Tu rutina</Text>
        <Text variant="body" tone="secondary" style={{ marginTop: 4 }}>
          {daysNum} días/semana · agrega ejercicios día por día
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140 }}>
        {/* Tabs de días (fijos: los define la frecuencia del onboarding) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {routine.days.map((d, i) => {
            const active = i === activeDayIdx;
            const isSource = i === copiedFrom;
            return (
              <PressableScale
                key={d.id}
                onPress={() => setActiveDayIdx(i)}
                pressScale={0.95}
                style={{
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: radius.full,
                  backgroundColor: active ? colors.primary.DEFAULT : colors.bg.elevated,
                  borderWidth: 1,
                  borderColor: active
                    ? colors.primary.DEFAULT
                    : isSource
                    ? colors.info.DEFAULT
                    : colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Text weight="bold" tone={active ? 'primary' : 'secondary'}>
                  {d.name}
                </Text>
                {d.exercises.length > 0 && (
                  <Text variant="caption" tone={active ? 'primary' : 'muted'} numeric>
                    {d.exercises.length}
                  </Text>
                )}
              </PressableScale>
            );
          })}
        </ScrollView>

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
                          backgroundColor: 'rgba(239,68,68,0.12)',
                          borderWidth: 1,
                          borderColor: 'rgba(239,68,68,0.35)',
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
          disabled={saving}
        />
        <Button
          title="Guardar rutina"
          variant="accent"
          onPress={handleSave}
          loading={saving}
          disabled={saving || totalExercises === 0}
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
  const dayNames = split.dayNames.slice(0, daysPerWeek);
  return {
    id: nid(),
    name: 'Mi rutina personalizada',
    splitType: split.id,
    days: dayNames.map((name) => ({ id: nid(), name, exercises: [] })),
    createdAt: new Date().toISOString(),
  };
}
