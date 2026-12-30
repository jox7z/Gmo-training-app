import { View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { REST_STEP, restClock } from '@/lib/restTimer';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  elapsed: number;
  /** Sin valor el reloj sube: el ejercicio no tiene tiempo de descanso. */
  countdown: number | undefined;
  /** Falso tras la última serie: ya no se descansa para nada. */
  hasNext: boolean;
  bottomInset: number;
  onAdjust: (delta: number) => void;
  onConfirm: () => void;
}

/** Modo lista: el descanso en una barra, sin tapar las series. */
export function WorkoutRestBar({ elapsed, countdown, hasNext, bottomInset, onAdjust, onConfirm }: Props) {
  const clock = restClock(elapsed, countdown);
  const timed = hasNext && countdown !== undefined;
  const left = timed ? Math.max(0, countdown - elapsed) / countdown : 0;

  return (
    <View style={{ backgroundColor: colors.bg.elevated, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ height: 4, width: `${left * 100}%`, backgroundColor: colors.primary.DEFAULT }} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: bottomInset + spacing.md,
        }}
      >
        {timed ? (
          <Chip
            label={`−${REST_STEP}`}
            accessibilityLabel={`Quitar ${REST_STEP} segundos`}
            disabled={left === 0}
            onPress={() => onAdjust(-REST_STEP)}
            style={{ minHeight: 44, alignSelf: 'center' }}
          />
        ) : null}
        <View accessible style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {hasNext ? clock.label : 'No queda nada pendiente'}
          </Text>
          {hasNext ? (
            <Text variant="metric" numeric numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {clock.value}
            </Text>
          ) : null}
        </View>
        {timed ? (
          <Chip
            label={`+${REST_STEP}`}
            accessibilityLabel={`Agregar ${REST_STEP} segundos`}
            onPress={() => onAdjust(REST_STEP)}
            style={{ minHeight: 44, alignSelf: 'center' }}
          />
        ) : null}
        <PressableScale
          onPress={onConfirm}
          accessibilityRole="button"
          accessibilityLabel={hasNext ? 'Terminar el descanso y seguir' : 'Finalizar entreno'}
          style={{
            minHeight: 44,
            justifyContent: 'center',
            paddingHorizontal: spacing.lg,
            borderRadius: radius.pill,
            backgroundColor: colors.action.DEFAULT,
          }}
        >
          <Text weight="bold" tone="ink" maxFontSizeMultiplier={1.3}>
            {hasNext ? 'Seguir' : 'Finalizar'}
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}
