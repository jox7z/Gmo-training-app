import { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import {
  filterAndSortExerciseProgress,
  getAvailableExerciseProgressMetadata,
  getExerciseProgressItemMetadata,
  type ExerciseProgressSortMode,
} from '@/lib/exerciseProgressPicker';
import { ExerciseThumb } from '@/components/ExerciseThumb';
import type { ExercisePerformance } from '@/lib/progressInsights';
import { colors, fontSize, radius, spacing } from '@/theme/tokens';
import type { Equipment, MuscleGroup } from '@/data/exercises';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recientes' },
  { value: 'most-trained', label: 'Más entrenados' },
  { value: 'all', label: 'Todos' },
] as const;

export interface ExerciseProgressPickerProps {
  items: readonly ExercisePerformance[];
  selectedId: string | null;
  onSelect: (item: ExercisePerformance) => void;
  /** Con texto, el selector se abre desde una fila simple en vez de la ficha. */
  rowLabel?: string;
}

export function ExerciseProgressPicker({
  items,
  selectedId,
  onSelect,
  rowLabel,
}: ExerciseProgressPickerProps) {
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [view, setView] = useState<'results' | 'muscles'>('results');
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<ExerciseProgressSortMode>('recent');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);

  const selected = items.find((item) => item.exerciseId === selectedId) ?? null;
  const selectedMetadata = selected
    ? getExerciseProgressItemMetadata(selected.exerciseId)
    : null;
  const availableMetadata = useMemo(
    () => getAvailableExerciseProgressMetadata(items),
    [items],
  );
  const displayedItems = useMemo(
    () =>
      filterAndSortExerciseProgress(items, {
        query,
        sortMode,
        muscle,
        equipment,
      }),
    [equipment, items, muscle, query, sortMode],
  );

  const resetFilters = () => {
    setView('results');
    setQuery('');
    setSortMode('recent');
    setMuscle(null);
    setEquipment(null);
  };

  const close = () => {
    Keyboard.dismiss();
    setVisible(false);
    resetFilters();
  };

  const requestClose = () => {
    if (view === 'muscles') {
      setView('results');
      return;
    }
    close();
  };

  const select = (item: ExercisePerformance) => {
    onSelect(item);
    close();
  };

  return (
    <>
      {rowLabel ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={rowLabel}
          accessibilityHint="Abre una lista buscable de ejercicios entrenados"
          accessibilityState={{ expanded: visible }}
          onPress={() => setVisible(true)}
          haptic={false}
          pressScale={0.98}
          style={styles.simpleRow}
        >
          <Text weight="semibold" style={styles.simpleRowLabel}>{rowLabel}</Text>
          <Text tone="secondary" numeric>{items.length}</Text>
          <Icon name="chevron-right" size={spacing.lg} color={colors.text.muted} />
        </PressableScale>
      ) : (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={
            selected
              ? `Cambiar ejercicio. Seleccionado: ${selected.name}`
              : 'Seleccionar ejercicio de progreso'
          }
          accessibilityHint="Abre una lista buscable de ejercicios entrenados"
          accessibilityState={{ expanded: visible }}
          onPress={() => setVisible(true)}
          haptic={false}
          pressScale={0.98}
          style={styles.selectedRow}
        >
          {selected ? (
            <ExerciseThumb exerciseId={selected.exerciseId} size={56} decorative style={styles.thumbnail} />
          ) : (
            <ExerciseThumb size={56} decorative style={styles.thumbnail} />
          )}
          <View style={styles.selectedCopy}>
            <Text weight="bold" numberOfLines={1}>
              {selected?.name ?? 'Seleccionar ejercicio'}
            </Text>
            {selected && selectedMetadata ? (
              <>
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {selectedMetadata.muscleLabel} · {selectedMetadata.equipmentLabel}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {sessionLabel(selected.sessions.length)} · Última{' '}
                  {formatExerciseDate(selected.latest.ms)}
                </Text>
              </>
            ) : (
              <Text variant="caption" tone="muted">
                Elige una opción para ver su progreso.
              </Text>
            )}
          </View>
          <Icon name="chevron-right" size={spacing.lg} color={colors.text.secondary} />
        </PressableScale>
      )}

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={requestClose}
        statusBarTranslucent
      >
        <View style={styles.modalRoot} accessibilityViewIsModal>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de ejercicios"
            onPress={close}
            style={styles.backdrop}
          />

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboardContainer}
          >
            <View
              style={[
                styles.sheet,
                { paddingBottom: Math.max(insets.bottom, spacing.lg) },
              ]}
            >
              <View style={styles.header}>
                <View style={styles.headerCopy}>
                  <Text variant="heading" accessibilityRole="header">
                    Elegir ejercicio
                  </Text>
                  <Text variant="caption" tone="muted">
                    Busca en todos tus ejercicios entrenados
                  </Text>
                </View>
                <IconButton
                  name="close"
                  accessibilityLabel="Cerrar selector"
                  onPress={close}
                  variant="surface"
                  size="sm"
                  haptic={false}
                />
              </View>

              <View style={styles.searchBox}>
                <Icon name="search" size={spacing.lg} color={colors.text.muted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Buscar por nombre"
                  placeholderTextColor={colors.text.muted}
                  accessibilityLabel="Buscar ejercicio por nombre"
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  clearButtonMode="while-editing"
                  style={styles.searchInput}
                />
                {query.length > 0 && Platform.OS !== 'ios' ? (
                  <IconButton
                    name="close"
                    accessibilityLabel="Limpiar búsqueda"
                    onPress={() => setQuery('')}
                    size="sm"
                    haptic={false}
                  />
                ) : null}
              </View>

              <SegmentedControl
                options={SORT_OPTIONS}
                value={sortMode}
                onValueChange={setSortMode}
                accessibilityLabel="Orden de ejercicios"
                haptic={false}
                style={styles.sortControl}
              />

              {view === 'results' ? (
                <>
                  {availableMetadata.muscles.length > 0 ? (
                    <View style={styles.muscleFilter}>
                      <Text variant="label" tone="muted">
                        MÚSCULO
                      </Text>
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`Filtro de músculo: ${
                          muscle === null
                            ? 'Todos'
                            : availableMetadata.muscles.find(
                                (option) => option.value === muscle,
                              )?.label ?? 'Todos'
                        }`}
                        accessibilityHint="Abre la lista de músculos"
                        onPress={() => {
                          Keyboard.dismiss();
                          setView('muscles');
                        }}
                        haptic={false}
                        pressScale={0.98}
                        style={styles.muscleFilterButton}
                      >
                        <Text weight="semibold" style={styles.muscleFilterValue}>
                          {muscle === null
                            ? 'Todos'
                            : availableMetadata.muscles.find(
                                (option) => option.value === muscle,
                              )?.label ?? 'Todos'}
                        </Text>
                        <Text variant="caption" tone="muted">
                          Elegir
                        </Text>
                        <Icon
                          name="chevron-right"
                          size={spacing.lg}
                          color={colors.text.secondary}
                        />
                      </PressableScale>
                    </View>
                  ) : null}

                  {availableMetadata.equipment.length > 0 ? (
                    <FilterRow label="Equipo">
                      {availableMetadata.equipment.map((option) => (
                        <Chip
                          key={option.value}
                          label={option.label}
                          selected={equipment === option.value}
                          onPress={() =>
                            setEquipment((current) =>
                              current === option.value ? null : option.value,
                            )
                          }
                          accessibilityHint="Filtra los ejercicios por equipo"
                          haptic={false}
                        />
                      ))}
                    </FilterRow>
                  ) : null}

                  <FlatList
                    data={displayedItems}
                    style={styles.list}
                    keyExtractor={(item) => item.exerciseId}
                    keyboardShouldPersistTaps="handled"
                    keyboardDismissMode="interactive"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[
                      styles.listContent,
                      displayedItems.length === 0 && styles.emptyListContent,
                    ]}
                    renderItem={({ item }) => {
                      const metadata = getExerciseProgressItemMetadata(item.exerciseId);
                      const isSelected = item.exerciseId === selectedId;

                      return (
                        <PressableScale
                          accessibilityRole="button"
                          accessibilityLabel={`${item.name}, ${metadata.muscleLabel}, ${metadata.equipmentLabel}, ${sessionLabel(item.sessions.length)}, última ${formatExerciseDate(item.latest.ms)}`}
                          accessibilityHint="Selecciona este ejercicio"
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => select(item)}
                          haptic={false}
                          pressScale={0.98}
                          style={[styles.itemRow, isSelected && styles.itemRowSelected]}
                        >
                          <ExerciseThumb exerciseId={item.exerciseId} size={52} decorative style={styles.thumbnail} />
                          <View style={styles.itemCopy}>
                            <Text weight="bold" numberOfLines={1}>
                              {item.name}
                            </Text>
                            <Text variant="caption" tone="secondary" numberOfLines={1}>
                              {metadata.muscleLabel} · {metadata.equipmentLabel}
                            </Text>
                            <Text variant="caption" tone="muted" numberOfLines={1}>
                              {sessionLabel(item.sessions.length)} · Última{' '}
                              {formatExerciseDate(item.latest.ms)}
                            </Text>
                          </View>
                          {isSelected ? (
                            <View style={styles.check}>
                              <Icon
                                name="check"
                                size={spacing.lg}
                                color={colors.primary.DEFAULT}
                              />
                            </View>
                          ) : null}
                        </PressableScale>
                      );
                    }}
                    ListEmptyComponent={
                      <View style={styles.emptyState}>
                        <Icon name="search" size={spacing.xl} color={colors.text.muted} />
                        <Text weight="bold">Sin resultados</Text>
                        <Text variant="caption" tone="muted" style={styles.emptyText}>
                          Prueba otro nombre o quita alguno de los filtros.
                        </Text>
                      </View>
                    }
                  />
                </>
              ) : (
                <View style={styles.musclePicker}>
                  <View style={styles.musclePickerHeader}>
                    <IconButton
                      name="chevron-left"
                      accessibilityLabel="Volver a resultados"
                      onPress={() => setView('results')}
                      variant="surface"
                      size="sm"
                      haptic={false}
                    />
                    <View style={styles.musclePickerCopy}>
                      <Text weight="bold">Elegir músculo</Text>
                      <Text variant="caption" tone="muted">
                        Muestra solo ejercicios de ese grupo
                      </Text>
                    </View>
                  </View>
                  <FlatList
                    data={[
                      { value: null, label: 'Todos' },
                      ...availableMetadata.muscles,
                    ]}
                    numColumns={2}
                    keyExtractor={(option) => option.value ?? 'all'}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    columnWrapperStyle={styles.muscleGridRow}
                    contentContainerStyle={styles.muscleGrid}
                    renderItem={({ item: option }) => {
                      const isSelected = muscle === option.value;
                      return (
                        <PressableScale
                          accessibilityRole="button"
                          accessibilityLabel={option.label}
                          accessibilityHint="Aplica este filtro y vuelve a los resultados"
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => {
                            setMuscle(option.value);
                            setView('results');
                          }}
                          haptic={false}
                          pressScale={0.98}
                          style={[
                            styles.muscleOption,
                            isSelected && styles.muscleOptionSelected,
                          ]}
                        >
                          <Text
                            weight="semibold"
                            numberOfLines={2}
                            style={styles.muscleOptionLabel}
                          >
                            {option.label}
                          </Text>
                          {isSelected ? (
                            <Icon
                              name="check"
                              size={spacing.lg}
                              color={colors.primary.DEFAULT}
                            />
                          ) : null}
                        </PressableScale>
                      );
                    }}
                  />
                </View>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.filterGroup}>
      <Text variant="label" tone="muted" style={styles.filterLabel}>
        {label}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chipRow}
      >
        {children}
      </ScrollView>
    </View>
  );
}

function sessionLabel(count: number): string {
  return `${count} ${count === 1 ? 'sesión' : 'sesiones'}`;
}

function formatExerciseDate(ms: number): string {
  if (!Number.isFinite(ms)) return 'sin fecha';
  return new Date(ms).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const styles = StyleSheet.create({
  simpleRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  simpleRowLabel: {
    flex: 1,
  },
  selectedRow: {
    minHeight: spacing['4xl'] + spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.card,
  },
  selectedCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  thumbnail: {
    borderRadius: radius.sm,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.bg.overlay,
  },
  keyboardContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '90%',
    flexShrink: 0,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.borderStrong,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.bg.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  searchBox: {
    minHeight: spacing['3xl'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.elevated,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    color: colors.text.primary,
    fontSize: fontSize.base,
  },
  sortControl: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  muscleFilter: {
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  muscleFilterButton: {
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  muscleFilterValue: {
    flex: 1,
  },
  filterGroup: {
    marginTop: spacing.md,
  },
  filterLabel: {
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  chipRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.sm,
  },
  list: {
    flexGrow: 1,
    flexShrink: 1,
  },
  musclePicker: {
    flex: 1,
    marginTop: spacing.md,
  },
  musclePickerHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  musclePickerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  muscleGrid: {
    gap: spacing.sm,
    padding: spacing.lg,
  },
  muscleGridRow: {
    gap: spacing.sm,
  },
  muscleOption: {
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
  },
  muscleOptionSelected: {
    backgroundColor: colors.primary.muted,
    borderColor: colors.primary.DEFAULT,
  },
  muscleOptionLabel: {
    flex: 1,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  itemRow: {
    minHeight: spacing['4xl'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.bg.elevated,
  },
  itemRowSelected: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.muted,
  },
  itemCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  check: {
    width: spacing['2xl'],
    height: spacing['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary.glow,
    backgroundColor: colors.bg.card,
  },
  emptyState: {
    flex: 1,
    minHeight: spacing['4xl'] * 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    maxWidth: spacing['4xl'] * 4,
    textAlign: 'center',
  },
});
