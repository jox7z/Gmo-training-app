import { useRef, useState } from 'react';
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Icon, type IconName } from '@/components/Icon';
import { PosterButton } from '@/components/ui/PosterButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { BigStepperInput, type BigStepperInputHandle } from '@/components/workout/BigStepperInput';
import { ExerciseDemo } from '@/components/workout/ExerciseDemo';
import { KEYBOARD_DONE_ID, KeyboardDone } from '@/components/workout/KeyboardDone';
import { PlateCalculatorModal } from '@/components/workout/PlateCalculatorModal';
import { SetProgressPills } from '@/components/workout/SetProgressPills';
import { exerciseFrames } from '@/data/exerciseImages';
import { exerciseById } from '@/data/exercises';
import { formatWeight, toDisplay } from '@/lib/units';
import type { PreviousSetValue } from '@/lib/workoutCompare';
import type { Unit } from '@/store/app';
import type { SetEntry, WorkoutExercise } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const ART_SIZE = Math.round(
  Math.max(84, Math.min(128, Dimensions.get('window').height * 0.15)),
);

interface Props {
  exercise: WorkoutExercise;
  set: SetEntry;
  setIndex: number;
  muscle?: string;
  previousSet: PreviousSetValue | null;
  unit: Unit;
  onWeightChange: (value: number) => void;
  onPlateWeightApply: (weightKg: number) => void;
  onRepsChange: (value: number) => void;
  onSwap: () => void;
  onSkip: () => void;
  onOpenDetails: () => void;
  onSave: () => void;
}

/** Modo una a una: la serie que toca, con su peso y repeticiones en grande. */
export function SetEditor({
  exercise,
  set,
  setIndex,
  muscle,
  previousSet,
  unit,
  onWeightChange,
  onPlateWeightApply,
  onRepsChange,
  onSwap,
  onSkip,
  onOpenDetails,
  onSave,
}: Props) {
  const { exerciseId, exerciseName } = exercise;
  const [platesOpen, setPlatesOpen] = useState(false);
  const weightInput = useRef<BigStepperInputHandle>(null);
  const repsInput = useRef<BigStepperInputHandle>(null);
  const frames = exerciseFrames(exerciseId);
  const save = () => {
    const weightValid = weightInput.current?.commit() ?? false;
    const repsValid = repsInput.current?.commit() ?? false;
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
      <KeyboardDone />

      <PressableScale
        onPress={onOpenDetails}
        accessibilityRole="button"
        accessibilityLabel={`${exerciseName}. Serie ${setIndex + 1} de ${exercise.sets.length}. Abrir información e historial`}
        accessibilityHint="Muestra instrucciones, sesiones y récords del ejercicio"
        haptic={false}
        pressScale={0.99}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginTop: -spacing.sm }}
      >
        <View
          style={{
            width: ART_SIZE,
            height: ART_SIZE,
            padding: spacing.xs,
            borderRadius: radius.sm,
            backgroundColor: colors.bg.card,
          }}
        >
          {frames ? (
            <ExerciseDemo key={exerciseId} frames={frames} name={exerciseName} />
          ) : (
            <ExerciseThumb exerciseId={exerciseId} size={ART_SIZE - spacing.sm} />
          )}
          <View style={{ position: 'absolute', right: spacing.xs, bottom: spacing.xs }}>
            <Icon name="info" size={16} color={colors.text.primary} />
          </View>
        </View>
        <View style={{ flex: 1, gap: spacing.xs, minWidth: 0 }}>
          <Text variant="caption" weight="bold" tone="secondary" maxFontSizeMultiplier={1.4} numeric>
            Serie {setIndex + 1} de {exercise.sets.length}
            {muscle ? ` · ${muscle}` : ''}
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
          <Text variant="caption" weight="semibold" tone="secondary" numeric>
            {previousSet
              ? `Anterior: ${formatWeight(previousSet.weightKg, unit)} × ${previousSet.reps}`
              : 'Primera vez con esta serie'}
          </Text>
        </View>
      </PressableScale>

      <View style={{ marginTop: spacing.md }}>
        <SetProgressPills
          total={exercise.sets.length}
          current={setIndex}
          completedCount={exercise.sets.filter((entry) => entry.isCompleted).length}
        />
      </View>

      <ScrollView
        style={{ flex: 1, marginHorizontal: -spacing.lg, marginTop: spacing.md }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
      >
        <BigStepperInput
          ref={weightInput}
          label={unit === 'kg' ? 'Kilos' : 'Libras'}
          value={toDisplay(set.weightKg, unit)}
          step={unit === 'kg' ? 2.5 : 5}
          decimals={unit === 'kg' ? 1 : 0}
          min={0}
          max={toDisplay(1000, unit)}
          onChange={onWeightChange}
          accessoryId={KEYBOARD_DONE_ID}
        />
        <BigStepperInput
          ref={repsInput}
          label="Repeticiones"
          tone="cream"
          value={set.reps}
          step={1}
          decimals={0}
          min={1}
          max={999}
          onChange={onRepsChange}
          accessoryId={KEYBOARD_DONE_ID}
        />
      </ScrollView>

      {/* Lo que se usa a veces, junto y sin competir con el botón. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.md }}>
        {exerciseById(exerciseId)?.equipment === 'barbell' ? (
          <Action
            icon="barbell"
            label="Discos"
            accessibilityLabel="Abrir calculadora de discos"
            hint="Calcula los discos necesarios por cada lado de la barra"
            onPress={() => {
              Keyboard.dismiss();
              setPlatesOpen(true);
            }}
          />
        ) : null}
        <Action
          icon="swap"
          label="Cambiar"
          accessibilityLabel="Cambiar ejercicio"
          hint="Elige otro ejercicio solo para esta sesión"
          onPress={onSwap}
        />
        <Action
          icon="skip"
          label="Saltar"
          accessibilityLabel={`Saltar ${exerciseName}`}
          hint="Deja fuera el ejercicio solo hoy; tu rutina no cambia"
          onPress={onSkip}
        />
      </View>

      <PosterButton title={set.isCompleted ? 'Guardar' : 'Serie hecha'} onPress={save} />
      <PlateCalculatorModal
        visible={platesOpen}
        unit={unit}
        currentWeightKg={set.weightKg}
        onClose={() => setPlatesOpen(false)}
        onApplyWeightKg={onPlateWeightApply}
      />
    </KeyboardAvoidingView>
  );
}

function Action({
  icon,
  label,
  accessibilityLabel,
  hint,
  onPress,
}: {
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={hint}
      haptic={false}
      pressScale={0.97}
      style={{
        flexGrow: 1,
        flexBasis: 0,
        minWidth: 'auto',
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.bg.elevated,
      }}
    >
      <Icon name={icon} size={16} color={colors.text.secondary} />
      <Text variant="caption" weight="semibold" tone="secondary" numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}
