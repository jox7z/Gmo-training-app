import { useState } from 'react';
import { Alert, View, useWindowDimensions } from 'react-native';

import { Icon } from '@/components/Icon';
import { WeightChart } from '@/components/WeightChart';
import { Button } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/PosterTitle';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { TextTabs } from '@/components/ui/TextTabs';
import { useToast } from '@/components/ui/Toast';
import { formatWeight } from '@/lib/progress';
import {
  useDeleteMeasurement,
  type BodyMeasurement,
  type BodyPeriod,
  type BodyTimelinePoint,
} from '@/lib/queries/body';
import type { Unit } from '@/store/app';
import { colors, radius, spacing } from '@/theme/tokens';

const PERIODS = [
  { value: '7d', label: '7 d' },
  { value: '30d', label: '30 d' },
  { value: '90d', label: '90 d' },
  { value: 'all', label: 'Todo' },
] as const satisfies readonly { value: BodyPeriod; label: string }[];

const RECENT = 5;

/** Peso actual, evolución y últimas mediciones. Va aparte del rendimiento. */
export function BodyWeightSection({
  measurements,
  timeline,
  measurementsLoading,
  timelineLoading,
  unit,
  period,
  onPeriodChange,
  onAdd,
  onOpenDetail,
}: {
  measurements: BodyMeasurement[];
  timeline: BodyTimelinePoint[];
  measurementsLoading: boolean;
  timelineLoading: boolean;
  unit: Unit;
  period: BodyPeriod;
  onPeriodChange: (period: BodyPeriod) => void;
  onAdd: () => void;
  onOpenDetail: () => void;
}) {
  const { width } = useWindowDimensions();
  const [listOpen, setListOpen] = useState(false);
  const latest = measurements[0];
  const recent = measurements.slice(0, RECENT);
  const composition = latest
    ? [
        latest.bodyFatPct !== undefined && `${latest.bodyFatPct.toFixed(1)}% grasa`,
        latest.musclePct !== undefined && `${latest.musclePct.toFixed(1)}% músculo`,
        latest.waterPct !== undefined && `${latest.waterPct.toFixed(1)}% agua`,
      ].filter(Boolean)
    : [];

  return (
    <View>
      <SectionTitle>Peso corporal</SectionTitle>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingVertical: spacing.lg,
        }}
      >
        <View style={{ flex: 1 }}>
          {measurementsLoading ? (
            <SkeletonGroup accessibilityLabel="Cargando mediciones de peso corporal">
              <Skeleton width="60%" height={34} />
            </SkeletonGroup>
          ) : latest ? (
            <>
              <Text variant="metric" numeric>{formatWeight(latest.weightKg, unit)}</Text>
              <Text variant="caption" tone="secondary">{formatDate(latest.recordedAt)}</Text>
              {composition.length > 0 ? (
                <Text variant="caption" tone="secondary">{composition.join(' · ')}</Text>
              ) : null}
            </>
          ) : (
            <Text tone="secondary">Aún no registras tu peso.</Text>
          )}
        </View>
        <Button
          title="Registrar"
          accessibilityLabel="Registrar peso de hoy"
          onPress={onAdd}
          flat
          style={{ borderRadius: radius.pill }}
        />
      </View>

      {timelineLoading ? (
        <SkeletonGroup accessibilityLabel="Cargando evolución del peso corporal">
          <Skeleton height={140} />
        </SkeletonGroup>
      ) : latest ? (
        <>
          <WeightChart
            data={timeline}
            unit={unit}
            chartWidth={width - spacing.lg * 2}
            chartHeight={spacing['4xl'] * 2 + spacing['3xl']}
          />
          <TextTabs
            options={PERIODS}
            value={period}
            onValueChange={onPeriodChange}
            accessibilityLabel="Rango del peso corporal"
          />
        </>
      ) : null}

      {latest ? (
        <>
          <FlatRow
            label="Últimas mediciones"
            hint={listOpen ? 'Oculta la lista' : 'Muestra las mediciones recientes; toca una para borrarla'}
            expanded={listOpen}
            onPress={() => setListOpen((open) => !open)}
          />
          {listOpen
            ? recent.map((item, index) => (
                <MeasurementRow
                  key={item.id}
                  measurement={item}
                  unit={unit}
                  showDivider={index < recent.length - 1}
                />
              ))
            : null}
          <FlatRow
            label="Ver detalle"
            hint="Muestra todas tus mediciones y su evolución"
            onPress={onOpenDetail}
          />
        </>
      ) : null}
    </View>
  );
}

function FlatRow({
  label,
  hint,
  expanded,
  onPress,
}: {
  label: string;
  hint: string;
  expanded?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      haptic={false}
      pressScale={0.98}
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      <Text weight="semibold" style={{ flex: 1 }}>{label}</Text>
      <View style={expanded ? { transform: [{ rotate: '90deg' }] } : undefined}>
        <Icon name="chevron-right" size={spacing.lg} color={colors.text.muted} />
      </View>
    </PressableScale>
  );
}

function MeasurementRow({
  measurement,
  unit,
  showDivider,
}: {
  measurement: BodyMeasurement;
  unit: Unit;
  showDivider: boolean;
}) {
  const toast = useToast();
  const remove = useDeleteMeasurement();
  const accessibleDetails = [
    formatWeight(measurement.weightKg, unit),
    formatDate(measurement.recordedAt),
    measurement.bodyFatPct !== undefined
      ? `${measurement.bodyFatPct.toFixed(1)} por ciento de grasa`
      : null,
    measurement.musclePct !== undefined
      ? `${measurement.musclePct.toFixed(1)} por ciento de músculo`
      : null,
  ]
    .filter(Boolean)
    .join(', ');

  const handleLongPress = () => {
    Alert.alert(
      'Medición',
      formatDate(measurement.recordedAt),
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: () =>
            remove.mutate(measurement.id, {
              onSuccess: () =>
                toast.show({ message: 'Medición eliminada', tone: 'success' }),
              onError: (err) =>
                toast.show({
                  message: err?.message ?? 'No se pudo eliminar',
                  tone: 'danger',
                }),
            }),
        },
      ],
    );
  };

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibleDetails}
      accessibilityHint="Abre opciones para borrar esta medición"
      onPress={handleLongPress}
      pressScale={0.99}
      haptic={false}
      style={{
        paddingVertical: spacing.sm,
        borderBottomWidth: showDivider ? 1 : 0,
        borderBottomColor: colors.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text weight="bold" numeric>
            {formatWeight(measurement.weightKg, unit)}
          </Text>
          <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {formatDate(measurement.recordedAt)}
          </Text>
        </View>
        {(measurement.bodyFatPct !== undefined ||
          measurement.musclePct !== undefined ||
          measurement.waterPct !== undefined) && (
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            {measurement.bodyFatPct !== undefined && (
              <SmallTag label={`${measurement.bodyFatPct.toFixed(1)}% grasa`} />
            )}
            {measurement.musclePct !== undefined && (
              <SmallTag label={`${measurement.musclePct.toFixed(1)}% músc`} />
            )}
          </View>
        )}
      </View>
    </PressableScale>
  );
}

function SmallTag({ label }: { label: string }) {
  return (
    <Text variant="caption" tone="secondary">
      {label}
    </Text>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}
