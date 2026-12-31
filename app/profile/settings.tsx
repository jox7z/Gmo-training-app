import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useToast } from '@/components/ui/Toast';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/Avatar';
import { Icon, IconName } from '@/components/Icon';
import { Loader } from '@/components/ui/Loader';
import { LegalSheet } from '@/components/LegalSheet';
import type { LegalDocId } from '@/lib/legalDocs';
import { DeleteAccountModal } from '@/components/DeleteAccountModal';
import { colors, spacing, radius } from '@/theme/tokens';
import { useAppStore, LOCAL_USER_ID, Unit } from '@/store/app';
import { useWorkoutsStore } from '@/store/workouts';
import { useRoutinesStore } from '@/store/routines';
import { useAchievementsStore } from '@/store/achievements';
import { isSupabaseConfigured } from '@/lib/supabase';
import { formatDuration } from '@/lib/units';
import { restLabel } from '@/lib/restTimer';
import { useGmoPreference } from '@/store/gmoPreference';
import { useRestPreference } from '@/store/restPreference';
import { StandardRestPicker } from '@/components/workout/RestTimerPicker';
import { labelGoals } from '@/lib/routineGenerator';
import { deleteAccount, updateProfile } from '@/lib/repos/profile';
import { shareUserDataExport } from '@/lib/downloadUserData';
import { fetchServerDataExport } from '@/lib/repos/dataExport';

/** Traduce el error crudo del RPC/red a un mensaje accionable en español. */
function deleteErrorMessage(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e ?? '');
  const msg = raw.toLowerCase();
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
    return 'No pudimos conectar. Intenta de nuevo.';
  }
  if (msg.includes('no autenticado') || msg.includes('jwt')) {
    return 'Tu sesión expiró. Vuelve a iniciar sesión e inténtalo otra vez.';
  }
  if (msg.includes('cuenta ajena') || msg.includes('permission') || msg.includes('denied')) {
    return 'Error de seguridad. Intenta de nuevo.';
  }
  return raw || 'No pudimos borrar tu cuenta. Intenta de nuevo.';
}

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const signOut = useAppStore((s) => s.signOut);
  const history = useWorkoutsStore((s) => s.history);
  const toast = useToast();
  const confirm = useConfirm();
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null);
  const gmoInWorkout = useGmoPreference((s) => s.duringWorkout);
  const standardRest = useRestPreference((s) => s.standard);
  const [restOpen, setRestOpen] = useState(false);
  const [savingUnit, setSavingUnit] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!profile) return <Loader />;

  // Se guarda también en la cuenta: al arrancar, el perfil remoto manda y una
  // unidad solo local volvería a la anterior.
  const toggleUnit = async () => {
    if (savingUnit) return;
    const next = { ...profile, unit: (profile.unit === 'kg' ? 'lb' : 'kg') as Unit };
    setSavingUnit(true);
    try {
      if (isSupabaseConfigured && profile.id !== LOCAL_USER_ID) await updateProfile(next);
      await setProfile(next);
    } catch {
      toast.show({ message: 'No se pudo cambiar la unidad. Inténtalo de nuevo.', tone: 'danger' });
    } finally {
      setSavingUnit(false);
    }
  };

  const handleSignOut = async () => {
    // El entreno en curso solo vive en el teléfono hasta que se termina.
    const openWorkout = useWorkoutsStore.getState().active !== null;
    const ok = await confirm({
      title: openWorkout ? 'Tienes un entreno sin terminar' : 'Cerrar sesión',
      message: openWorkout
        ? 'Si cierras sesión se borran las series que hiciste hoy. Termínalo antes para guardarlas.'
        : '¿Seguro que quieres salir? Tus datos quedan guardados en la nube.',
      confirmLabel: openWorkout ? 'Salir y borrarlo' : 'Cerrar sesión',
      destructive: true,
    });
    if (!ok) return;
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  };

  const handleExportData = async () => {
    await shareUserDataExport(
      {
        profile,
        routines: useRoutinesStore.getState().routines,
        history: useWorkoutsStore.getState().history,
        achievements: useAchievementsStore.getState().unlocked,
      },
      {
        canUseServer: isSupabaseConfigured && profile.id !== LOCAL_USER_ID,
        fetchServer: fetchServerDataExport,
      },
    );
  };

  const handleDeleteConfirm = async () => {
    setDeleteError(null);
    setDeletingAccount(true);
    try {
      await deleteAccount(profile.id);

      // El servidor ya no tiene nada: limpiamos también el dispositivo para que la
      // próxima cuenta que inicie sesión aquí no herede historial/rutinas/logros.
      await Promise.all([
        useWorkoutsStore.getState().clearAll(),
        useRoutinesStore.getState().clearAll(),
        useAchievementsStore.getState().reset(),
      ]);
      queryClient.clear();

      setShowDeleteModal(false);
      // signOut vacía el store y dispara la redirección a /auth/login desde _layout.
      await signOut();
    } catch (e) {
      setDeleteError(deleteErrorMessage(e));
      setDeletingAccount(false); // el modal sigue abierto para reintentar
    }
  };

  const totalDuration = history.reduce((a, w) => a + (w.durationSeconds ?? 0), 0);

  return (
    <Screen>
      <ScreenHeader
        title="Configuración"
        subtitle="Cuenta, unidades y preferencias de la app"
        padded={false}
        style={{ marginBottom: spacing.md }}
      />

      {/* Profile preview */}
      <Pressable onPress={() => router.push('/profile/edit')}>
        <Card padding="lg" variant="raised">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
            <View style={{ position: 'relative' }}>
              <Avatar uri={profile.avatarUrl} name={profile.displayName} size={64} />
              <View
                style={{
                  position: 'absolute',
                  bottom: -2,
                  right: -2,
                  width: 24,
                  height: 24,
                  borderRadius: radius.full,
                  backgroundColor: colors.action.DEFAULT,
                  borderWidth: 2,
                  borderColor: colors.bg.elevated,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="camera" size={12} color={colors.ink} />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="heading">{profile.displayName}</Text>
              <Text variant="caption" tone="muted">@{profile.username}</Text>
              <Text variant="caption" tone="brand" weight="semibold" style={{ marginTop: 4 }}>
                Editar perfil
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.text.muted} />
          </View>
        </Card>
      </Pressable>

      {/* CUENTA */}
      <SectionTitle>Cuenta</SectionTitle>
      <Card padding={0}>
        <Row
          icon="edit"
          label="Editar perfil"
          subtitle="Nombre, username, bio, ubicación"
          onPress={() => router.push('/profile/edit')}
        />
        <Row
          icon="camera"
          label="Foto de perfil"
          onPress={() => router.push('/profile/edit')}
        />
        <Row
          icon="lock"
          label="Cambiar contraseña"
          onPress={() => router.push('/auth/forgot-password')}
          last
        />
      </Card>

      {/* PREFERENCIAS */}
      <SectionTitle>Preferencias</SectionTitle>
      <Card padding={0}>
        <Row label="Unidad de peso" value={profile.unit.toUpperCase()} onPress={toggleUnit} />
        <Row label="Meta semanal" value={`${profile.weeklyGoalDays} días`} />
        <Row
          label="Descanso estándar"
          subtitle="Entre series, si el ejercicio no tiene el suyo. Solo en este teléfono"
          expanded={restOpen}
          value={restLabel(standardRest)}
          onPress={() => setRestOpen((open) => !open)}
          last={restOpen}
        />
        {restOpen ? (
          <View
            style={{
              paddingHorizontal: spacing.lg,
              paddingBottom: spacing.lg,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <StandardRestPicker />
          </View>
        ) : null}
        <Row
          label="GMO durante el entreno"
          subtitle="Sale al acabar un ejercicio y en los récords. Solo en este teléfono"
          value={gmoInWorkout ? 'Sí' : 'No'}
          onPress={() => useGmoPreference.getState().setDuringWorkout(!gmoInWorkout)}
        />
        <Row label="Nivel" value={profile.level} />
        <Row
          label={profile.goals.length > 1 ? 'Objetivos' : 'Objetivo'}
          value={labelGoals(profile.goals)}
          last
        />
      </Card>

      {/* ESTADÍSTICAS */}
      <SectionTitle>Estadísticas</SectionTitle>
      <Card padding={0}>
        <Row
          icon="dumbbell"
          label="Entrenamientos registrados"
          value={String(history.length)}
        />
        <Row
          icon="clock"
          label="Tiempo total"
          value={formatDuration(totalDuration)}
        />
        <Row
          icon="share"
          label="Actividades publicadas"
          value={String(history.filter((w) => w.isPublished).length)}
          last
        />
      </Card>

      <SectionTitle>Comunidad</SectionTitle>
      <Card padding={0}>
        {isSupabaseConfigured ? (
          <Row icon="lock" label="Usuarios bloqueados" onPress={() => router.push('/profile/blocked')} />
        ) : null}
        <Row
          icon="users"
          label="Normas de la comunidad"
          onPress={() => setLegalDoc('guidelines')}
          last
        />
      </Card>

      <SectionTitle>Acerca de</SectionTitle>
      <Card padding={0}>
        <Row icon="info" label="Términos y condiciones" onPress={() => setLegalDoc('terms')} />
        <Row icon="lock" label="Política de privacidad" onPress={() => setLegalDoc('privacy')} />
        <Row
          icon="info"
          label="Créditos y licencias"
          onPress={() => router.push('/profile/credits')}
          last
        />
      </Card>

      {/* CUENTA — auth */}
      {isSupabaseConfigured && (
        <>
          <SectionTitle>Sesión</SectionTitle>
          <Button
            title="Cerrar sesión"
            variant="secondary"
            onPress={() => void handleSignOut()}
            loading={signingOut}
            leftIcon={<Icon name="logout" size={16} color={colors.text.primary} />}
            fullWidth
          />
          <Pressable
            onPress={() => {
              setDeleteError(null);
              setShowDeleteModal(true);
            }}
            hitSlop={10}
            style={{ marginTop: spacing.md, alignSelf: 'center', padding: spacing.sm }}
          >
            <Text variant="caption" style={{ color: colors.danger }} weight="semibold">
              Borrar cuenta
            </Text>
          </Pressable>
        </>
      )}

      <Text variant="caption" tone="muted" style={{ marginTop: spacing.xl, textAlign: 'center' }}>
        Gmo Training App · v0.1.0
      </Text>

      <LegalSheet doc={legalDoc} onClose={() => setLegalDoc(null)} />

      <DeleteAccountModal
        visible={showDeleteModal}
        onCancel={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        onExport={handleExportData}
        loading={deletingAccount}
        error={deleteError}
      />
    </Screen>
  );
}
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text
      variant="label"
      tone="muted"
      style={{ marginTop: spacing['2xl'], marginBottom: spacing.sm, paddingHorizontal: 4 }}
    >
      {children}
    </Text>
  );
}

function Row({
  icon,
  label,
  subtitle,
  value,
  onPress,
  last,
  expanded,
}: {
  icon?: IconName;
  label: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  last?: boolean;
  /** Si la fila despliega contenido debajo, si está abierto. */
  expanded?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 14,
          paddingHorizontal: spacing.lg,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: colors.border,
          gap: spacing.md,
        }}
      >
        {icon && (
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: radius.md,
              backgroundColor: colors.bg.elevated,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={icon} size={16} color={colors.text.secondary} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text>{label}</Text>
          {subtitle && (
            <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>{subtitle}</Text>
          )}
        </View>
        {value && (
          <Text tone="secondary" weight="semibold">{value[0].toUpperCase() + value.slice(1)}</Text>
        )}
        {onPress && (
          <View style={expanded === undefined ? undefined : { transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}>
            <Icon name="chevron-right" size={16} color={colors.text.muted} />
          </View>
        )}
      </View>
    </Pressable>
  );
}
