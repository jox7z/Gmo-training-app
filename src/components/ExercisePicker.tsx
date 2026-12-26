import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseThumb } from '@/components/ExerciseThumb';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { useReduceMotion } from '@/components/ui/useReduceMotion';
import {
  EQUIPMENT_LABELS,
  EXERCISES,
  MUSCLE_FILTER_GROUPS,
  MUSCLE_GROUP_LABELS,
  type Exercise,
} from '@/data/exercises';
import { searchExercises } from '@/lib/exerciseSearch';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  group: string;
  onGroupChange: (g: string) => void;
  onSelect: (id: string) => void;
}

/**
 * Selector de ejercicios con buscador y filtro por grupo muscular.
 * Compartido por el editor de rutinas (`app/routine/[id].tsx`) y el
 * constructor rápido del onboarding (`app/routine/builder.tsx`).
 */
export function ExercisePicker({ visible, onClose, group, onGroupChange, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const muscles = MUSCLE_FILTER_GROUPS.find((item) => item.id === group)?.muscles ?? [];
    const list =
      muscles.length > 0 ? EXERCISES.filter((item) => muscles.includes(item.muscle)) : EXERCISES;
    return searchExercises(list, query);
  }, [group, query]);

  const listRef = useRef<FlatList<Exercise>>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Los mejores resultados están arriba: se vuelve al principio en cada búsqueda.
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [group, query]);

  const count = results.length;
  useEffect(() => {
    if (!visible || !query.trim()) return;
    const timer = setTimeout(() => {
      AccessibilityInfo.announceForAccessibility(
        count === 0 ? 'Sin resultados' : `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`,
      );
    }, 600);
    return () => clearTimeout(timer);
  }, [visible, query, count]);

  const close = () => {
    setQuery('');
    onClose();
  };

  const search = (text: string) => {
    // Empezar a escribir busca en todo: un filtro de antes no debe esconder resultados.
    if (!query && text && group !== 'all') onGroupChange('all');
    setQuery(text);
  };

  return (
    <Modal visible={visible} animationType={reduceMotion ? 'none' : 'slide'} transparent onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, backgroundColor: colors.bg.overlay, justifyContent: 'flex-end' }}
      >
        {/* Alto fijo para que no salte al filtrar; con teclado usa todo lo que queda */}
        <View
          accessibilityViewIsModal
          style={{
            height: keyboardOpen ? '100%' : '88%',
            maxHeight: windowHeight - insets.top,
            paddingTop: spacing.lg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            backgroundColor: colors.bg.base,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: spacing.lg,
              paddingRight: spacing.sm,
            }}
          >
            <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
              Ejercicios
            </Text>
            <IconButton
              name="close"
              accessibilityLabel="Cerrar"
              onPress={close}
              haptic={false}
              style={{ width: 44, height: 44 }}
            />
          </View>

          <View
            style={{
              minHeight: 48,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              marginTop: spacing.sm,
              marginHorizontal: spacing.lg,
              paddingHorizontal: spacing.md,
              borderRadius: radius.lg,
              backgroundColor: colors.bg.track,
            }}
          >
            <Icon name="search" size={spacing.lg} color={colors.text.secondary} />
            <TextInput
              value={query}
              onChangeText={search}
              placeholder="Buscar por nombre"
              placeholderTextColor={colors.text.muted}
              accessibilityLabel="Buscar ejercicio por nombre"
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              clearButtonMode="while-editing"
              style={{
                flex: 1,
                minWidth: 0,
                paddingVertical: spacing.md,
                color: colors.text.primary,
                fontSize: fontSize.base,
                letterSpacing: 0,
              }}
            />
            {query.length > 0 && Platform.OS !== 'ios' ? (
              <IconButton
                name="close"
                accessibilityLabel="Borrar búsqueda"
                onPress={() => setQuery('')}
                size="sm"
                haptic={false}
              />
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ marginTop: spacing.md, flexGrow: 0 }}
            contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}
          >
            {MUSCLE_FILTER_GROUPS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={item.id === group}
                onPress={() => onGroupChange(item.id)}
                haptic={false}
              />
            ))}
          </ScrollView>

          <FlatList<Exercise>
            ref={listRef}
            data={results}
            keyExtractor={(item) => item.id}
            style={{ marginTop: spacing.md, flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: spacing.lg,
              paddingBottom: insets.bottom + spacing.lg,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <ExerciseRow
                exercise={item}
                onPress={() => {
                  onSelect(item.id);
                  close();
                }}
              />
            )}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', gap: spacing.md, paddingTop: spacing['2xl'] }}>
                <Text weight="bold" style={{ textAlign: 'center' }}>{`No hay ejercicios con «${query.trim()}»`}</Text>
                {group !== 'all' ? (
                  <Button
                    title="Buscar en todos"
                    variant="secondary"
                    size="sm"
                    onPress={() => onGroupChange('all')}
                  />
                ) : (
                  <Text tone="secondary" style={{ textAlign: 'center' }}>Prueba con otra palabra o elige un músculo.</Text>
                )}
              </View>
            }
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ExerciseRow({ exercise, onPress }: { exercise: Exercise; onPress: () => void }) {
  const detail = `${MUSCLE_GROUP_LABELS[exercise.muscle]} · ${EQUIPMENT_LABELS[exercise.equipment]}`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}, ${detail}`}
      accessibilityHint="Lo agrega a este día"
      onPress={onPress}
      haptic={false}
      pressScale={0.98}
      style={{
        minHeight: 68,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <ExerciseThumb exerciseId={exercise.id} size={48} decorative />
      <View style={{ flex: 1 }}>
        <Text weight="semibold" numberOfLines={2}>{exercise.name}</Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>{detail}</Text>
      </View>
    </PressableScale>
  );
}
