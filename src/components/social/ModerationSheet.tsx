import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Icon } from '@/components/Icon';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { useBlockUser, useReport } from '@/lib/queries/moderation';
import {
  REPORT_REASONS,
  type ModerationTarget,
  type ReportReason,
} from '@/lib/repos/moderation';
import { colors, spacing } from '@/theme/tokens';

type Step = 'menu' | 'reasons' | 'reported' | 'block' | 'blocked';

const SUBJECT = { post: 'esta publicación', comment: 'este comentario', user: 'este perfil' } as const;

interface Props {
  /** null = cerrada. */
  target: ModerationTarget | null;
  onClose: () => void;
  onBlocked?: () => void;
}

/** Denunciar y bloquear en una sola hoja: encadenar Modals falla en iOS. */
export function ModerationSheet({ target, onClose, onBlocked }: Props) {
  const [step, setStep] = useState<Step>('menu');
  const [failed, setFailed] = useState(false);
  const report = useReport();
  const block = useBlockUser();
  const visible = target !== null;

  useEffect(() => {
    if (!visible) return;
    setStep('menu');
    setFailed(false);
  }, [visible]);

  const who = target?.username ? `@${target.username}` : 'a quien lo creó';
  const subject = target ? target.subject ?? SUBJECT[target.type] : '';
  const busy = report.isPending || block.isPending;

  const go = (next: Step) => {
    setFailed(false);
    setStep(next);
  };
  const sendReport = (reason: ReportReason) => {
    if (!target || busy) return;
    setFailed(false);
    report.mutate(
      { target, reason },
      { onSuccess: () => go('reported'), onError: () => setFailed(true) },
    );
  };
  const confirmBlock = () => {
    if (!target || busy) return;
    setFailed(false);
    block.mutate(target.userId, {
      onSuccess: () => go('blocked'),
      onError: () => setFailed(true),
    });
  };
  const close = () => {
    onClose();
    if (step === 'blocked') onBlocked?.();
  };

  const title = {
    menu: 'Opciones',
    reasons: '¿Qué ocurre?',
    reported: 'Gracias por avisar',
    block: `¿Bloquear ${who}?`,
    blocked: 'Cuenta bloqueada',
  }[step];

  return (
    <Sheet visible={visible} onClose={close} title={title}>
      {step === 'menu' ? (
        <>
          <Option label={`Denunciar ${subject}`} onPress={() => go('reasons')} />
          <Option label={`Bloquear ${who}`} onPress={() => go('block')} />
        </>
      ) : null}

      {step === 'reasons'
        ? REPORT_REASONS.map((reason) => (
            <Option
              key={reason.id}
              label={reason.label}
              disabled={busy}
              onPress={() => sendReport(reason.id)}
            />
          ))
        : null}

      {step === 'reported' ? (
        <>
          <Text tone="secondary">
            Recibimos tu denuncia. La otra persona no sabrá que fuiste tú.
          </Text>
          <Button title={`Bloquear ${who}`} variant="secondary" onPress={() => go('block')} />
          <Button title="Listo" onPress={close} />
        </>
      ) : null}

      {step === 'block' ? (
        <>
          <Text tone="secondary">
            Dejarán de seguirse y no verán las publicaciones ni los comentarios del otro. Puedes
            desbloquear en Configuración.
          </Text>
          <Button title="Bloquear" variant="danger" loading={block.isPending} onPress={confirmBlock} />
          <Button title="Cancelar" variant="secondary" onPress={close} />
        </>
      ) : null}

      {step === 'blocked' ? <Button title="Listo" onPress={close} /> : null}

      {failed ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
          No se pudo completar. Revisa tu conexión e inténtalo de nuevo.
        </Text>
      ) : null}
    </Sheet>
  );
}

function Option({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      haptic={false}
      pressScale={0.98}
      style={styles.option}
    >
      <Text style={styles.optionLabel}>{label}</Text>
      <Icon name="chevron-right" size={spacing.lg} color={colors.text.muted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  option: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, minHeight: 48 },
  optionLabel: { flex: 1 },
});
