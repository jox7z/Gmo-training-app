import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { OTP_CODE_LENGTH, sanitizeOtpInput } from '@/lib/auth/otpCode';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  value: string;
  onChange: (code: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

/**
 * Una casilla por cifra. Debajo hay un solo campo transparente, para que pegar y
 * el autorrelleno del código sigan funcionando. Sin `letterSpacing`: iOS recicla
 * el campo nativo y la separación pasaba a la pantalla siguiente.
 */
export function CodeInput({ value, onChange, onSubmit, disabled }: Props) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, OTP_CODE_LENGTH - 1);

  return (
    <View>
      <View
        style={{ flexDirection: 'row', gap: spacing.sm }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: OTP_CODE_LENGTH }, (_, index) => {
          const digit = value[index];
          return (
            <View
              key={index}
              style={{
                flex: 1,
                height: 64,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.sm,
                borderWidth: 2,
                borderColor: focused && index === active ? colors.primary.DEFAULT : digit ? colors.action.DEFAULT : colors.border,
                backgroundColor: digit ? colors.action.DEFAULT : colors.bg.track,
              }}
            >
              <Text variant="title" tone="ink" maxFontSizeMultiplier={1.2}>{digit ?? ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        value={value}
        onChangeText={(text) => onChange(sanitizeOtpInput(text))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        editable={!disabled}
        accessibilityLabel={`Código de ${OTP_CODE_LENGTH} cifras`}
        keyboardType="number-pad"
        inputMode="numeric"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoCorrect={false}
        returnKeyType="go"
        caretHidden
        selectionColor="transparent"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          color: 'transparent',
          backgroundColor: 'transparent',
        }}
      />
    </View>
  );
}
