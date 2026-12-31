import { useRouter } from 'expo-router';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/theme/tokens';

/** Un ejercicio de la sesión. Tocarlo explica cómo se hace. */
export function SessionExerciseRow({
  exerciseId,
  name,
  detail,
  spokenDetail,
  current = false,
}: {
  exerciseId: string;
  name: string;
  detail: string;
  spokenDetail: string;
  /** El que está en marcha. */
  current?: boolean;
}) {
  const router = useRouter();
  return (
    <PressableScale
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exerciseId } })}
      haptic={false}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={[name, current && 'actual', spokenDetail].filter(Boolean).join(', ')}
      accessibilityHint="Explica cómo se hace"
      style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}
    >
      <ExerciseThumb exerciseId={exerciseId} size={48} decorative />
      <Text weight="semibold" numberOfLines={2} style={{ flex: 1 }}>
        {name}
      </Text>
      <Text tone={current ? 'brand' : 'muted'} weight={current ? 'semibold' : 'regular'} numeric>
        {detail}
      </Text>
    </PressableScale>
  );
}
