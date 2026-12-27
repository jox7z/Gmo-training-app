/**
 * MyRoutinesSheet — "Mis rutinas": lista, activa, edita, duplica y borra
 * rutinas (hasta MAX_ROUTINES) y abre los caminos para crear otra.
 * Escrituras con los hooks de `useStoreRoutine`; lecturas, activar y duplicar
 * desde el store.
 */
import { useState } from 'react';
import { View, type HostInstance } from 'react-native';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useDuplicateRoutine, useRemoveRoutine } from '@/lib/useStoreRoutine';
import {
  MAX_ROUTINES,
  selectCanAddRoutine,
  useRoutinesStore,
  type Routine,
} from '@/store/routines';
import { colors, radius, spacing } from '@/theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  returnFocusTarget?: HostInstance | number | null;
}

const MIN_TARGET = 44;

/** Días de entreno a la semana; sin días marcados, cuántas sesiones se alternan. */
function weekSummary({ days }: Routine): string {
  const planned = days.reduce((total, day) => total + (day.weekdays?.length ?? 0), 0);
  if (planned > 0) return `${planned} ${planned === 1 ? 'día' : 'días'} a la semana`;
  return `${days.length} ${days.length === 1 ? 'sesión' : 'sesiones en orden'}`;
}

function ActionLink({
  label,
  accessibilityLabel,
  onPress,
  danger,
}: {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      pressScale={0.95}
      style={{
        minHeight: MIN_TARGET,
        minWidth: MIN_TARGET,
        justifyContent: 'center',
        paddingHorizontal: spacing.md,
      }}
    >
      <Text
        variant="caption"
        weight="bold"
        style={{ color: danger ? colors.danger : colors.text.secondary }}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

export function MyRoutinesSheet({ visible, onClose, returnFocusTarget }: Props) {
  const router = useRouter();
  const toast = useToast();
  const removeRoutine = useRemoveRoutine();
  const duplicateRoutine = useDuplicateRoutine();
  // Confirmación dentro de esta hoja: abrir otro modal encima lo descarta iOS.
  const [pendingDelete, setPendingDelete] = useState<Routine | null>(null);
  const routines = useRoutinesStore((s) => s.routines);
  const activeId = useRoutinesStore((s) => s.activeRoutineId);
  const canAdd = useRoutinesStore(selectCanAddRoutine);
  const effectiveActiveId = activeId ?? routines[0]?.id ?? null;

  const select = (routine: Routine) => {
    useRoutinesStore.getState().setActiveRoutine(routine.id);
    onClose();
  };

  const edit = (routine: Routine) => {
    onClose();
    router.push({ pathname: '/routine/[id]', params: { id: routine.id } });
  };

  const duplicate = (routine: Routine) => {
    const copy = duplicateRoutine(routine.id);
    toast.show(
      copy
        ? { message: `Copia creada: «${copy.name}»`, tone: 'info', durationMs: 3000 }
        : {
            message: `Puedes tener hasta ${MAX_ROUTINES} rutinas. Borra una para crear otra.`,
            tone: 'info',
            durationMs: 4000,
          },
    );
  };

  const remove = (routine: Routine) => setPendingDelete(routine);

  const confirmRemove = () => {
    if (pendingDelete) removeRoutine(pendingDelete.id);
    setPendingDelete(null);
  };

  const goTo = (go: () => void) => {
    onClose();
    go();
  };

  return (
    <Sheet
      visible={visible}
      onClose={() => {
        setPendingDelete(null);
        onClose();
      }}
      title="Mis rutinas"
      subtitle={`${routines.length} de ${MAX_ROUTINES}`}
      scroll
      returnFocusTarget={returnFocusTarget}
    >
      {pendingDelete ? (
        <View
          accessibilityRole="alert"
          style={{
            gap: spacing.sm,
            padding: spacing.md,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
          }}
        >
          <Text weight="bold">Borrar rutina</Text>
          <Text tone="secondary">
            {`¿Borrar «${pendingDelete.name}»? Tu historial de entrenos no se borra.`}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button title="Cancelar" variant="secondary" onPress={() => setPendingDelete(null)} fullWidth />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Borrar" variant="danger" onPress={confirmRemove} fullWidth />
            </View>
          </View>
        </View>
      ) : null}
      {routines.map((routine) => {
        const isActive = routine.id === effectiveActiveId;
        return (
          <View
            key={routine.id}
            style={{
              borderWidth: 1,
              borderColor: isActive ? colors.primary.DEFAULT : colors.border,
              borderRadius: radius.md,
              overflow: 'hidden',
            }}
          >
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`${routine.name}, ${weekSummary(routine)}${isActive ? ', activa' : ''}`}
              accessibilityHint={isActive ? undefined : 'Activar esta rutina'}
              accessibilityState={{ selected: isActive }}
              onPress={() => select(routine)}
              pressScale={0.98}
              style={{
                minHeight: MIN_TARGET,
                padding: spacing.md,
                gap: spacing.xs,
              }}
            >
              <Text variant="body" weight="bold" numberOfLines={2}>
                {routine.name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Text variant="caption" tone="secondary">
                  {weekSummary(routine)}
                </Text>
                {isActive ? (
                  <Text
                    variant="caption"
                    weight="bold"
                    style={{ color: colors.primary.DEFAULT }}
                  >
                    Activa
                  </Text>
                ) : null}
              </View>
            </PressableScale>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <ActionLink
                label="Editar"
                accessibilityLabel={`Editar ${routine.name}`}
                onPress={() => edit(routine)}
              />
              <ActionLink
                label="Duplicar"
                accessibilityLabel={`Duplicar ${routine.name}`}
                onPress={() => duplicate(routine)}
              />
              <ActionLink
                label="Borrar"
                accessibilityLabel={`Borrar ${routine.name}`}
                onPress={() => void remove(routine)}
                danger
              />
            </View>
          </View>
        );
      })}

      <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
        <Text variant="label" tone="secondary">Nueva rutina</Text>
        <Button
          title="Elegir plantilla"
          variant="secondary"
          disabled={!canAdd}
          onPress={() => goTo(() => router.push('/routine/templates'))}
          fullWidth
        />
        <Button
          title="Crear desde cero"
          variant="secondary"
          disabled={!canAdd}
          onPress={() =>
            goTo(() => router.push({ pathname: '/routine/[id]', params: { id: 'new' } }))
          }
          fullWidth
        />
        {!canAdd ? (
          <Text variant="caption" tone="secondary">
            Puedes tener hasta {MAX_ROUTINES} rutinas
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
