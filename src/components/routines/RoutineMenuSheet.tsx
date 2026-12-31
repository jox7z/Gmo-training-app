import { useMemo, useState } from 'react';
import { View, type HostInstance } from 'react-native';
import { useRouter } from 'expo-router';

import { MuscleVolumeMap } from '@/components/MuscleVolumeMap';
import { RoutineQualityCard } from '@/components/routines/RoutineQualityCard';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { calculatePlannedMuscleVolume } from '@/lib/muscleVolume';
import { computeRoutineQualityScore } from '@/lib/routineQualityScore';
import { hasFixedDays } from '@/lib/weeklyPlan';
import { useAppStore } from '@/store/app';
import type { Routine } from '@/store/routines';
import { spacing } from '@/theme/tokens';

type Section = 'menu' | 'quality' | 'muscles';

interface Props {
  visible: boolean;
  routine: Routine;
  /** Sesión que se está viendo: es la que se suele querer ajustar. */
  dayId: string | undefined;
  returnFocusTarget: HostInstance | number | null;
  onClose: () => void;
  onOpenRoutines: () => void;
}

/** Todo lo de la rutina que no hace falta para entrenar hoy. */
export function RoutineMenuSheet({ visible, routine, dayId, returnFocusTarget, onClose, onOpenRoutines }: Props) {
  const router = useRouter();
  const [view, setView] = useState<Section>('menu');
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    // Al abrir, no al cerrar: así no cambia de contenido mientras baja.
    if (visible) setView('menu');
  }
  const perWeek = useAppStore((state) => state.profile?.weeklyGoalDays ?? 4);
  const gender = useAppStore((state) => state.profile?.sex ?? 'male');
  const quality = useMemo(() => computeRoutineQualityScore(routine, perWeek), [routine, perWeek]);
  const volume = useMemo(() => calculatePlannedMuscleVolume(routine, { perWeek }), [routine, perWeek]);

  /** iOS no abre otra pantalla ni otra hoja mientras esta baja. */
  const leave = (go: () => void) => {
    onClose();
    setTimeout(go, 400);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      returnFocusTarget={returnFocusTarget}
      title={view === 'quality' ? 'Calidad' : view === 'muscles' ? 'Músculos' : routine.name}
      scroll
    >
      {view === 'menu' ? (
        <View>
          <Row
            title="Editar rutina"
            onPress={() =>
              leave(() => router.push({ pathname: '/routine/[id]', params: { id: routine.id, dayId } }))
            }
          />
          <Row
            title="Cómo entrenas"
            value={hasFixedDays(routine.days) ? 'Días fijos' : 'En orden'}
            onPress={() =>
              leave(() => router.push({ pathname: '/routine/schedule', params: { id: routine.id } }))
            }
          />
          <Row title="Calidad" value={quality.label} onPress={() => setView('quality')} />
          <Row title="Músculos" onPress={() => setView('muscles')} />
          <Row title="Mis rutinas" onPress={() => leave(onOpenRoutines)} />
        </View>
      ) : (
        <View>
          <Row title="Volver" quiet onPress={() => setView('menu')} />
          {view === 'quality' ? (
            <RoutineQualityCard result={quality} />
          ) : (
            <MuscleVolumeMap results={volume} frequencyUnit="días/semana" gender={gender} />
          )}
        </View>
      )}
    </Sheet>
  );
}

function Row({
  title,
  value,
  quiet = false,
  onPress,
}: {
  title: string;
  value?: string;
  quiet?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      haptic={false}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={[title, value].filter(Boolean).join(', ')}
      style={{ minHeight: quiet ? 44 : 58, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
    >
      <Text weight="semibold" tone={quiet ? 'secondary' : 'primary'} style={{ flex: 1 }}>
        {title}
      </Text>
      {value ? <Text tone="muted">{value}</Text> : null}
    </PressableScale>
  );
}
