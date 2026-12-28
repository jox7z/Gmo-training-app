import { Icon } from '@/components/Icon';
import { Input } from '@/components/ui/Input';
import { colors } from '@/theme/tokens';

interface Props {
  name: string;
  onChange: (name: string) => void;
}

/** Nombre de la sesión, justo bajo sus pestañas. Al tocarlo se selecciona para escribir encima. */
export function SessionNameInput({ name, onChange }: Props) {
  return (
    <Input
      label="Nombre del día"
      placeholder="Upper, Pierna, Empuje…"
      value={name}
      onChangeText={onChange}
      selectTextOnFocus
      returnKeyType="done"
      rightAdornment={<Icon name="edit" size={18} color={colors.text.secondary} />}
    />
  );
}
