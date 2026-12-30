import { View } from 'react-native';
import { colors, radius, spacing } from '@/theme/tokens';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/ui/PressableScale';
import type { WorkoutViewMode } from '@/store/workoutView';

interface Props {
  context: string;
  /** Tiempo total formateado; null oculta el chip. */
  elapsedLabel: string | null;
  /** Un segmento por ejercicio de la sesión; vacío oculta la barra. */
  segments: { done: number; total: number }[];
  /** Abre la lista de ejercicios desde el texto central; null lo deja como texto. */
  onOpenList: (() => void) | null;
  /** Modo de vista actual y cómo cambiarlo; null antes de empezar. */
  view: { mode: WorkoutViewMode; onToggle: () => void } | null;
  /** Antes de empezar cierra; con el entreno en marcha lo minimiza. */
  onClose: () => void;
  canMinimize: boolean;
  /** Termina y guarda la sesión en cualquier momento; null oculta la acción. */
  onFinish: (() => void) | null;
}

/**
 * Header del workout activo: cerrar + contexto + chip de tiempo total, y
 * debajo una barra de progreso global segmentada (un segmento por ejercicio).
 * El accent sweep animado vive en la pantalla (depende de un Animated.Value local).
 */
export function WorkoutHeader({ context, elapsedLabel, segments, onOpenList, view, onClose, canMinimize, onFinish }: Props) {
  return (
    <View style={{ paddingHorizontal: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Botón cerrar sesión — escala 0.88, hitSlop generoso */}
        <PressableScale
          onPress={onClose}
          hitSlop={8}
          pressScale={0.88}
          accessibilityRole="button"
          accessibilityLabel={canMinimize ? 'Minimizar entrenamiento' : 'Cerrar entrenamiento'}
          accessibilityHint={canMinimize ? 'Sigue corriendo mientras usas la app' : undefined}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          {canMinimize ? (
            <View style={{ transform: [{ rotate: '90deg' }] }}>
              <Icon name="chevron-right" size={22} color={colors.text.secondary} />
            </View>
          ) : (
            <Icon name="close" size={18} color={colors.text.muted} />
          )}
        </PressableScale>
        {onOpenList ? (
          <PressableScale
            onPress={onOpenList}
            haptic={false}
            pressScale={0.97}
            accessibilityRole="button"
            accessibilityLabel={`${context}. Ver los ejercicios de hoy`}
            accessibilityHint="Para ir a otro ejercicio o saltarlo"
            style={{
              flex: 1,
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              marginHorizontal: spacing.sm,
            }}
          >
            <Text variant="caption" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {context}
            </Text>
            <View style={{ transform: [{ rotate: '90deg' }] }}>
              <Icon name="chevron-right" size={14} color={colors.text.secondary} />
            </View>
          </PressableScale>
        ) : (
          <Text
            variant="caption"
            tone="muted"
            numberOfLines={1}
            style={{ flex: 1, textAlign: 'center', marginHorizontal: spacing.md }}
          >
            {context}
          </Text>
        )}
        {elapsedLabel !== null ? (
          <View
            style={{
              minWidth: 44,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text variant="caption" tone="secondary" numeric maxFontSizeMultiplier={1.2}>
              {elapsedLabel}
            </Text>
          </View>
        ) : (
          <View style={{ width: 36 }} />
        )}
        {view ? (
          <PressableScale
            onPress={view.onToggle}
            haptic={false}
            pressScale={0.92}
            accessibilityRole="button"
            accessibilityLabel={view.mode === 'list' ? 'Ver una serie a la vez' : 'Ver todos los ejercicios en lista'}
            accessibilityHint="No pierdes nada de lo anotado"
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.sm,
              backgroundColor: colors.bg.elevated,
            }}
          >
            <Icon name={view.mode === 'list' ? 'card' : 'list'} size={20} color={colors.text.primary} />
          </PressableScale>
        ) : null}
        {onFinish ? (
          <PressableScale
            onPress={onFinish}
            pressScale={0.95}
            accessibilityRole="button"
            accessibilityLabel="Terminar entrenamiento"
            accessibilityHint="Guarda las series completadas"
            style={{
              minHeight: 44,
              paddingLeft: spacing.md,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text variant="caption" weight="bold" maxFontSizeMultiplier={1.2}>Terminar</Text>
          </PressableScale>
        ) : null}
      </View>

      {segments.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 4, marginTop: spacing.sm }}>
          {segments.map((seg, i) => {
            const pct = seg.total > 0 ? Math.min(seg.done / seg.total, 1) : 0;
            return (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 5,
                  borderRadius: radius.sm,
                  backgroundColor: colors.bg.elevated,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${pct * 100}%`,
                    height: '100%',
                    borderRadius: radius.sm,
                    backgroundColor: colors.text.primary,
                  }}
                />
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
