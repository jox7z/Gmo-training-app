import { StyleSheet, Text as RNText, TextProps, type TextStyle } from 'react-native';
import {
  colors,
  displayFont,
  fontWeight,
  typography,
  type TypographyVariant,
} from '@/theme/tokens';

type Tone = 'primary' | 'ink' | 'secondary' | 'muted' | 'accent' | 'brand' | 'danger' | 'success';

interface Props extends TextProps {
  variant?: TypographyVariant;
  tone?: Tone;
  weight?: keyof typeof fontWeight;
  numeric?: boolean;
  /** Fuerza (o quita) la letra de GMO; por defecto la llevan titulares y números. */
  display?: boolean;
}

const DISPLAY_VARIANTS: ReadonlySet<TypographyVariant> = new Set([
  'display',
  'title',
  'headline',
  'metric',
  'timer',
  'metricLg',
]);

const toneColors: Record<Tone, string> = {
  primary: colors.text.primary,
  /** Sobre un relleno crema o naranja. */
  ink: colors.ink,
  secondary: colors.text.secondary,
  muted: colors.text.muted,
  accent: colors.primary.DEFAULT,
  brand: colors.primary.DEFAULT,
  danger: colors.danger,
  success: colors.success,
};

export function Text({ variant = 'body', tone = 'primary', weight, numeric, display, style, ...rest }: Props) {
  const variantStyle = typography[variant];
  const flattenedStyle = StyleSheet.flatten(style) as TextStyle | undefined;
  const overridesFontSizeWithoutLineHeight =
    flattenedStyle?.fontSize !== undefined && flattenedStyle.lineHeight === undefined;
  const resolvedVariantStyle = overridesFontSizeWithoutLineHeight
    ? { ...variantStyle, lineHeight: undefined }
    : variantStyle;

  const resolvedWeight = weight ? fontWeight[weight] : variantStyle.fontWeight;
  const usesDisplay = display ?? DISPLAY_VARIANTS.has(variant);

  return (
    <RNText
      {...rest}
      style={[
        {
          ...resolvedVariantStyle,
          color: toneColors[tone],
          fontWeight: resolvedWeight,
          fontVariant: numeric ? ['tabular-nums'] : undefined,
        },
        style,
        // Al final: un `fontWeight` heredado haría una negrita falsa sobre la fuente.
        usesDisplay && {
          fontFamily: Number(resolvedWeight) >= 800 ? displayFont.black : displayFont.bold,
          fontWeight: 'normal',
        },
      ]}
    />
  );
}
