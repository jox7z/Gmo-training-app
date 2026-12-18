import { StyleProp, View, ViewStyle } from 'react-native';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/Icon';
import { exerciseFrames } from '@/data/exerciseImages';
import { ExerciseDemo } from './ExerciseDemo';

interface Props {
  exerciseId: string;
  name: string;
  subtitle?: string;
  /** El alto lo controla el padre (flex / maxHeight). */
  style?: StyleProp<ViewStyle>;
}

/** Demostración del ejercicio con su nombre debajo: el texto nunca tapa el dibujo. */
export function ExerciseHero({ exerciseId, name, subtitle, style }: Props) {
  const frames = exerciseFrames(exerciseId);

  return (
    <View
      style={[
        {
          borderRadius: radius.lg,
          overflow: 'hidden',
          backgroundColor: colors.bg.elevated,
          minHeight: 160,
          padding: spacing.lg,
          gap: spacing.sm,
        },
        style,
      ]}
    >
      <View style={{ flex: 1, minHeight: 0 }}>
        {frames ? (
          <ExerciseDemo key={exerciseId} frames={frames} name={name} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="dumbbell" size={48} color={colors.text.muted} />
          </View>
        )}
      </View>

      <View>
        <Text
          style={{
            fontSize: fontSize['2xl'],
            fontWeight: '900',
            color: colors.text.primary,
            letterSpacing: -0.5,
          }}
          numberOfLines={2}
        >
          {name}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
