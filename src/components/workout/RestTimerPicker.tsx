import { ScrollView, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { formatRest, REST_OPTIONS, restLabel, spokenRest } from '@/lib/restTimer';
import { useRestPreference } from '@/store/restPreference';
import { spacing } from '@/theme/tokens';

interface Props {
  /** Descanso propio del ejercicio; sin valor usa el estándar y 0 es sin tiempo. */
  value: number | undefined;
  onChange: (seconds: number | undefined) => void;
}

/** Descanso de un ejercicio: el estándar, ninguno u otro tiempo. */
export function RestTimerPicker({ value, onChange }: Props) {
  const standard = useRestPreference((state) => state.standard);
  const setStandard = useRestPreference((state) => state.setStandard);
  return (
    <View>
      <Options
        value={value}
        onChange={onChange}
        first={
          <Chip
            label={`Estándar · ${restLabel(standard)}`}
            accessibilityLabel={`Descanso estándar, ${spokenRest(standard)}`}
            selected={value === undefined}
            onPress={() => onChange(undefined)}
          />
        }
      />
      {value !== undefined && value !== standard ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityHint="Cambia el descanso de todos los ejercicios sin tiempo propio"
          onPress={() => {
            setStandard(value);
            onChange(undefined);
          }}
          haptic={false}
          pressScale={0.98}
          style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
        >
          <Text variant="caption" tone="brand" weight="bold">
            {value === 0 ? 'Quitar el descanso en todos' : `Usar ${formatRest(value)} como estándar`}
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

/** El mismo selector para cambiar el estándar, en Ajustes. */
export function StandardRestPicker() {
  const standard = useRestPreference((state) => state.standard);
  const setStandard = useRestPreference((state) => state.setStandard);
  return <Options value={standard} onChange={setStandard} />;
}

function Options({
  value,
  onChange,
  first,
}: {
  value: number | undefined;
  onChange: (seconds: number) => void;
  first?: React.ReactNode;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: spacing.sm }}
    >
      {first}
      <Chip label="Sin tiempo" selected={value === 0} onPress={() => onChange(0)} />
      {REST_OPTIONS.map((seconds) => (
        <Chip
          key={seconds}
          label={formatRest(seconds)}
          accessibilityLabel={`Descanso de ${spokenRest(seconds)}`}
          selected={value === seconds}
          onPress={() => onChange(seconds)}
        />
      ))}
    </ScrollView>
  );
}
