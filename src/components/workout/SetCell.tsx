import { forwardRef, useImperativeHandle, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Keyboard, Platform, TextInput } from 'react-native';

import { KEYBOARD_DONE_ID } from '@/components/workout/KeyboardDone';
import {
  formatNumericInput,
  normalizeNumericValue,
  numericAccessibilityValue,
  parseNumericInput,
} from '@/lib/numericInput';
import { colors, fontSize, fontWeight, radius } from '@/theme/tokens';

export interface SetCellHandle {
  /** Falso si lo escrito no vale; entonces se marca el borde. */
  commit: () => boolean;
}

interface Props {
  label: string;
  value: number;
  decimals: number;
  min: number;
  max: number;
  width: number;
  /** Serie hecha: el número sin recuadro, pero todavía editable. */
  plain: boolean;
  onChange: (value: number) => void;
}

/** Número editable de una fila del modo lista. Mismas reglas que `BigStepperInput`. */
export const SetCell = forwardRef<SetCellHandle, Props>(function SetCell(
  { label, value, decimals, min, max, width, plain, onChange },
  ref,
) {
  const bounds = { min, max, decimals };
  // Solo hay borrador mientras se escribe; si no, manda el valor guardado.
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const latest = useRef<string | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const text = draft ?? formatNumericInput(normalizeNumericValue(value, bounds), decimals);

  useImperativeHandle(ref, () => ({
    commit: () => {
      const valid = latest.current === null || parseNumericInput(latest.current, bounds) !== null;
      setInvalid(!valid);
      if (!valid) {
        input.current?.focus();
        AccessibilityInfo.announceForAccessibility(`${label}: escribe un número válido`);
      }
      return valid;
    },
  }));

  return (
    <TextInput
      ref={input}
      value={text}
      onChangeText={(next) => {
        latest.current = next;
        setDraft(next);
        setInvalid(false);
        const parsed = parseNumericInput(next, bounds);
        if (parsed !== null && parsed !== value) onChange(parsed);
      }}
      onBlur={() => {
        // Vacío o mal escrito se queda a la vista: volver al valor anterior lo guardaría sin avisar.
        if (latest.current !== null && parseNumericInput(latest.current, bounds) === null) {
          setInvalid(true);
          return;
        }
        latest.current = null;
        setDraft(null);
        setInvalid(false);
      }}
      selectTextOnFocus
      keyboardType="decimal-pad"
      returnKeyType="done"
      onSubmitEditing={Keyboard.dismiss}
      inputAccessoryViewID={Platform.OS === 'ios' ? KEYBOARD_DONE_ID : undefined}
      accessibilityLabel={label}
      accessibilityValue={numericAccessibilityValue(text, '')}
      accessibilityHint={invalid ? 'Introduce un número válido' : undefined}
      maxFontSizeMultiplier={1.2}
      style={{
        width,
        height: 44,
        paddingVertical: 0,
        paddingHorizontal: 2,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: invalid ? colors.danger : 'transparent',
        backgroundColor: plain ? 'transparent' : colors.bg.track,
        color: colors.text.primary,
        fontSize: fontSize.base,
        fontWeight: fontWeight.semibold,
        fontVariant: ['tabular-nums'],
        textAlign: 'center',
      }}
    />
  );
});
