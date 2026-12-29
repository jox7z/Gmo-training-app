import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '@/theme/tokens';
import { formatRest } from '@/lib/restTimer';
import { WorkoutMetric } from '@/components/workout/WorkoutMetric';

interface Props {
  elapsed: number;
  /** Descanso que eligió la persona: cuenta atrás. Sin él, solo tiempo transcurrido. */
  countdown?: number;
  size?: number;
}

/** Vuelta completa del anillo cuando no hay tiempo elegido; no es un objetivo. */
const OPEN_SCALE = 180;

/**
 * Reloj de descanso. Cuenta atrás solo si la persona eligió un tiempo, y al
 * terminar sigue sumando; no afirma recuperación ni recomienda una duración.
 */
export function RestRing({ elapsed, countdown, size = 260 }: Props) {
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;

  const remaining = countdown === undefined ? null : Math.max(0, countdown - elapsed);
  const filled =
    countdown === undefined ? Math.min(elapsed / OPEN_SCALE, 1) : (remaining ?? 0) / countdown;
  const offset = circumference * (1 - filled);
  const done = remaining === 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.bg.track}
          strokeWidth={stroke}
          fill="none"
        />
        {/* Progreso */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.text.primary}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          // Con extremos redondos, un trazo vacío pintaría un punto.
          opacity={filled > 0 ? 1 : 0}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <WorkoutMetric
        label={done ? 'Descanso listo' : 'Descanso'}
        value={
          done ? `+${formatRest(elapsed - countdown!)}` : formatRest(remaining ?? elapsed)
        }
        align="center"
        prominent
      />
    </View>
  );
}
