import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useGlobalSearchParams, useRouter, useSegments } from 'expo-router';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { NATIVE_TAB_BAR_HEIGHT } from '@/components/ui/useTabBarClearance';
import { useOpenRest } from '@/components/workout/useOpenRest';
import { WORKOUT_BAR_HEIGHT, useWorkoutMinimized } from '@/components/workout/useWorkoutBarSpace';
import { restClock } from '@/lib/restTimer';
import { formatDuration } from '@/lib/units';
import { resumePending } from '@/lib/workoutPosition';
import { useWorkoutScreen } from '@/store/workoutScreen';
import { useWorkoutsStore, type Workout } from '@/store/workouts';
import { enter, exit } from '@/theme/motion';
import { colors, radius, spacing } from '@/theme/tokens';

/** Pantallas para explorar. Fuera quedan las que tienen su propio botón abajo. */
const ROUTES = new Set([
  '(tabs)',
  'exercise',
  'profile',
  'discover',
  'communities',
  'notifications',
  'ranking',
  'events',
  'achievements',
]);

/** El entreno minimizado: sigue corriendo mientras se explora la app; un toque lo abre. */
export function MinimizedWorkoutBar() {
  const minimized = useWorkoutMinimized();
  const workout = useWorkoutsStore((state) => state.active);
  const segments = useSegments() as string[];
  // La ficha abierta desde el editor tiene debajo una rutina sin guardar.
  const { from } = useGlobalSearchParams<{ from?: string }>();
  const editing = segments[1] === 'edit' || segments[1] === 'new' || from === 'editor';
  if (!minimized || !workout || !ROUTES.has(segments[0]) || editing) return null;
  return <Bar workout={workout} inTabs={segments[0] === '(tabs)'} />;
}

function Bar({ workout, inTabs }: { workout: Workout; inTabs: boolean }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const rest = useOpenRest();
  const lastEntryId = useWorkoutScreen((state) => state.lastExerciseEntryId);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const since = (from: number) => Math.max(0, Math.floor((now - from) / 1000));
  const position = rest ? rest.next : resumePending(workout, lastEntryId);
  const exercise = position && workout.exercises[position.exIdx];
  const clock = rest?.next ? restClock(since(rest.startedAt), rest.countdown) : null;
  const left =
    clock && rest?.countdown ? Math.max(0, 1 - since(rest.startedAt) / rest.countdown) : 0;
  const detail = clock
    ? `${clock.label} ${clock.value}`
    : `En curso · ${formatDuration(since(Date.parse(workout.startedAt)))}`;
  const title = exercise
    ? `${exercise.exerciseName} · ${position.setIdx + 1}/${exercise.sets.length}`
    : 'Todo hecho. Falta terminar';

  return (
    <Animated.View
      entering={enter()}
      exiting={exit()}
      style={{
        position: 'absolute',
        left: spacing.sm,
        right: spacing.sm,
        bottom: insets.bottom + (inTabs ? NATIVE_TAB_BAR_HEIGHT : 0) + spacing.xs,
      }}
    >
      <PressableScale
        onPress={() => {
          // Se oculta ya: un segundo toque abriría otra pantalla de entreno.
          useWorkoutScreen.getState().setOpen(true);
          router.push('/workout/active');
        }}
        accessibilityRole="button"
        accessibilityLabel={`Volver al entreno. ${title}. ${detail}`}
        pressScale={0.98}
        style={{
          minHeight: WORKOUT_BAR_HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.borderStrong,
          backgroundColor: colors.bg.elevated,
          overflow: 'hidden',
        }}
      >
        {exercise ? (
          <ExerciseThumb exerciseId={exercise.exerciseId} size={40} transition={0} decorative />
        ) : null}
        <View style={{ flex: 1 }}>
          <Text weight="bold" numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {title}
          </Text>
          <Text
            variant="caption"
            tone={clock ? 'brand' : 'secondary'}
            weight="semibold"
            numeric
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {detail}
          </Text>
        </View>
        <View style={{ transform: [{ rotate: '-90deg' }] }}>
          <Icon name="chevron-right" size={20} color={colors.text.secondary} />
        </View>
        {left > 0 ? (
          <View
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              height: 3,
              width: `${left * 100}%`,
              backgroundColor: colors.primary.DEFAULT,
            }}
          />
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}
