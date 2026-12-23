import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GmoCharacter } from '@/components/GmoCharacter';
import { Icon } from '@/components/Icon';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import { Text } from '@/components/ui/Text';
import type { GmoGains, GmoScene } from '@/lib/gmoScenes';
import { colors, radius, spacing } from '@/theme/tokens';

const GMO_SIZE = 214;
const GMO_OPEN = 186;
/** En móviles bajos deja sitio al botón. */
const SHORT_SCREEN = 700;
/** Con el teclado abierto GMO se hunde tras el borde y solo asoma la cabeza. */
const GMO_PEEKING = 146;
const MAX_WIDTH = 600;

interface Props {
  /** Titular en dos tintas: la primera parte en crema y `accent` en naranja. */
  title: string;
  accent: string;
  /** Lo que dice GMO. */
  line: string;
  scene?: GmoScene;
  gains?: GmoGains;
  onBack?: () => void;
  children?: ReactNode;
}

function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/** Cartel de entrada: el mismo campo carbón del Inicio, con GMO asomado al formulario. */
export function AuthPoster({ title, accent, line, scene = 'idle', gains = 1, onBack, children }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const open = height < SHORT_SCREEN ? GMO_PEEKING : GMO_OPEN;
  const reduce = useReduceMotion();
  const keyboardOpen = useKeyboardOpen();
  const [headlineHeight, setHeadlineHeight] = useState<number | null>(null);
  const progress = useSharedValue(0);

  useEffect(() => {
    const target = keyboardOpen ? 1 : 0;
    progress.value = reduce ? target : withTiming(target, { duration: 240 });
  }, [keyboardOpen, progress, reduce]);

  const headlineStyle = useAnimatedStyle(() => ({
    height: headlineHeight === null ? undefined : headlineHeight * (1 - progress.value),
    opacity: 1 - progress.value,
  }));
  const gmoStyle = useAnimatedStyle(() => ({
    height: open + (GMO_PEEKING - open) * progress.value,
  }));

  const column = Math.min(width, MAX_WIDTH);
  const longest = Math.max(...`${title} ${accent}`.split(/\s+/).map((word) => word.length));
  const size = Math.max(24, Math.min(38, Math.floor((column - spacing.lg * 2) / (longest * 0.82))));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.base }}>
      <StatusBar style="light" />
      <View style={{ backgroundColor: colors.bg.card, paddingTop: insets.top }}>
        <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Volver"
              style={{ width: 44, height: 44, marginLeft: spacing.sm, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="chevron-left" size={24} color={colors.text.primary} />
            </Pressable>
          ) : null}

          <Animated.View style={[{ overflow: 'hidden' }, headlineStyle]}>
            <View
              onLayout={(event) => setHeadlineHeight(event.nativeEvent.layout.height)}
              style={{
                position: headlineHeight === null ? 'relative' : 'absolute',
                left: 0,
                right: 0,
                paddingHorizontal: spacing.lg,
                paddingTop: onBack ? spacing.xs : spacing.xl,
              }}
            >
              <Text
                variant="display"
                accessibilityRole="header"
                maxFontSizeMultiplier={1.15}
                style={{ fontSize: size, lineHeight: Math.round(size * 1.16) }}
              >
                {`${title}\n`}<Text variant="display" tone="brand" style={{ fontSize: size, lineHeight: Math.round(size * 1.16) }}>{accent}</Text>
              </Text>
            </View>
          </Animated.View>

          <Animated.View style={[{ overflow: 'hidden' }, gmoStyle]}>
            <View style={{ position: 'absolute', right: -14, top: spacing.sm }}>
              <GmoCharacter scene={scene} gains={gains} size={GMO_SIZE} />
            </View>
            <Text
              weight="semibold"
              maxFontSizeMultiplier={1.2}
              accessibilityLabel={`GMO dice: ${line}`}
              style={{ width: Math.max(108, column - 252), marginTop: spacing.md, marginLeft: spacing.lg }}
            >
              {line}
            </Text>
          </Animated.View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
        }}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

/**
 * GMO saluda al llegar y cierra los ojos mientras se escribe la contraseña.
 * Pasa `password` a los `onFocus`/`onBlur` de los campos secretos.
 */
export function useGmoLooksAway() {
  const [away, setAway] = useState(false);
  const [scene, setScene] = useState<GmoScene>('hello');
  return {
    away,
    scene,
    password: {
      onFocus: () => {
        setAway(true);
        setScene('noLook');
      },
      onBlur: () => {
        setAway(false);
        setScene('idle');
      },
    },
  };
}

/** Aviso bajo el formulario. GMO no reacciona a los errores. */
export function AuthNotice({ message, tone }: { message: string; tone: 'danger' | 'success' }) {
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.sm,
        borderLeftWidth: 3,
        borderLeftColor: colors[tone],
        backgroundColor: colors.bg.card,
      }}
    >
      <Text variant="caption">{message}</Text>
    </View>
  );
}

/** Enlace de texto con zona táctil completa. */
export function AuthLink({ lead, label, onPress, align = 'center' }: {
  lead?: string;
  label: string;
  onPress: () => void;
  align?: 'center' | 'flex-end';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={lead ? `${lead} ${label}` : label}
      style={{ minHeight: 44, alignSelf: align, justifyContent: 'center' }}
    >
      <Text variant="caption" tone="secondary">
        {lead ? `${lead} ` : ''}
        <Text variant="caption" tone="brand" weight="bold">{label}</Text>
      </Text>
    </Pressable>
  );
}
