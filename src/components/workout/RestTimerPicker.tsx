import { ScrollView } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { formatRest, REST_OPTIONS, spokenRest } from '@/lib/restTimer';
import { spacing } from '@/theme/tokens';

interface Props {
  value: number | undefined;
  onChange: (seconds: number | undefined) => void;
}

/** Tiempos de descanso en una fila deslizable. "Sin tiempo" es la opción normal. */
export function RestTimerPicker({ value, onChange }: Props) {
  // Un valor fuera de la lista (ajustado con ±15 s) también se muestra elegido.
  const options =
    value === undefined || (REST_OPTIONS as readonly number[]).includes(value)
      ? REST_OPTIONS
      : [...REST_OPTIONS, value].sort((a, b) => a - b);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: spacing.sm }}
    >
      <Chip label="Sin tiempo" selected={value === undefined} onPress={() => onChange(undefined)} />
      {options.map((seconds) => (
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
